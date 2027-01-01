# Board without a host

Status: spec, nothing built yet.

Today «Табло» (Board) needs a presenter. The room's creator does not play: they hear the
answers spoken aloud and judge them (`Judge`, `Reveal`, `Continue`, `JudgeFinal`). This spec adds
a second way to play: **no host**. In it the creator plays like everyone else, answers are typed
on the phone and checked automatically, and the table settles a close call by voting.

The hosted game stays as it is. Everything below applies only when the room plays without a host.

## The setting

- `BoardRoundSettings.host: "person" | "none"` (default `"person"`). It is set wherever round
  settings are set today: the room-create form, a game night's round, and the Board setup screen
  before `Begin`. The setup screen shows it as a segmented control: «Ведущий: человек / без
  ведущего» ("Host: a person / no host").
- `Table.hosted: boolean` keeps the choice for the whole game. `Begin` reads it. With no host,
  `order` includes the room's creator, and the seat limits become 2–8 contestants and 2–8 seats.
- `GameDefinition.host` becomes `HostRole | ((settings) => HostRole)`. Board answers `"plays"`
  without a host. The lobby seat count (`client/session` lobby view, `seat-bounds.ts`) and the
  TV's "host presents" badge read it through one helper, `hostRoleOf(game, settings)`.
- The room's creator keeps the room powers that are not judging: `Begin`, `EndRound` (from a
  menu, with a system confirmation) and `PlayAgain`. `Judge`, `Reveal`, `Continue` and
  `JudgeFinal` are refused (`WrongPhase`) in a game without a host.

## Answers and how they are checked

- Each question (and the final) gets optional `aliases: string[]`, at most 8 items of at most
  120 characters each. Every alias is another spelling the game accepts. The authoring guide,
  the pack editor, the AI plans (`board-plan.ts`) and `questionsOf` learn about them.
- A typed answer goes through three checks in order; the first that decides wins:
  1. **Match.** The normalized response equals the normalized answer or an alias. Normalizing
     folds case, «ё», punctuation, quotes and spacing, and drops a leading article
     (a/an/the). No model is called.
  2. **AI judge.** `server/ai` `judgeAnswer({ question, answer, aliases, response, locale })`
     returns the strict schema `{ verdict: "yes" | "no" | "unsure" }`. It runs on the
     cheapest configured model with a short prompt: "accept obvious misspellings, word order and
     partial names that clearly identify the answer; reject a different answer; unsure
     otherwise". At most one call per typed answer; an identical (question, response) pair in the
     same room reuses the earlier verdict.
  3. **Vote.** On `unsure`, or when the judge does not answer in time, the players other than
     the one who answered vote on their phones. The answer is accepted unless a strict majority
     of the votes cast says no, so a tie or an empty vote keeps the benefit of the doubt.
- The verdict records how it was reached, `by: "match" | "ai" | "vote"`, so the screens can say
  why.

### Judge requests: effects as data

Games stay pure. Today a step returns timers; it will also return judge requests:

```ts
interface Step<State, Event, Action> {
  readonly state: State;
  readonly events: ReadonlyArray<Event>;
  readonly timers: ReadonlyArray<TimerCommand<Action>>;
  readonly requests: ReadonlyArray<JudgeRequest>; // new, empty by default
}
interface JudgeRequest {
  readonly id: string; // the attempt it judges, e.g. "r2:t1:c3:ana:1"
  readonly question: string;
  readonly answer: string;
  readonly aliases: ReadonlyArray<string>;
  readonly response: string;
  readonly locale: "en" | "ru";
}
```

- The room host (`server/room/live/src/host`) hands each request to `AnswerJudge`, a new tag
  in `server/room/contract`. The worker implements it over `AiGateway` and the owner's AI quota
  (action `judge-answer`). The host then applies `JudgeAnswered { id, verdict }` with a new
  actor, `Actor.Service`.
- The game also schedules `board:judge` (`JUDGE_TIMEOUT_MS = 8_000`). If that timer fires first,
  the verdict counts as `unsure`. A late or stale verdict (its `id` no longer matches) is
  rejected like a stale timer. Without an AI provider, `AnswerJudge` answers `unsure` at once.

## State machine (no host)

```
Picking ──PickCell / last cell opens by itself──┬──────────────► Reading
   ▲                                            ├─ gift cell ──► Gifting ──Gift──► Typing(solo)
   │                                            └─ bid cell ───► Bidding ──BidsClosed/all──► Typing(solo)
   │
Reading ──BuzzersOpen (timer)──► Buzzing ──Buzz──► Typing
                                    │                 │  SubmitAnswer(text) or AnswerClosed (timer: "")
                                    │                 ▼
                                    │            (match?) ──yes/no──► Judged
                                    │                 │ no match
                                    │                 ▼
                                    │             Checking ──JudgeAnswered yes/no──► Judged
                                    │                 │ unsure / JudgeTimedOut
                                    │                 ▼
                                    │             Voting ──all voted / VotesClosed──► Judged
                                    │
                                    └──BuzzWindowClosed──► Revealed (nobody answered)

Judged: right → +stake, control → Revealed
        wrong, solo → −stake → Revealed
        wrong, buzzer → −stake → Buzzing again for those who have not tried
                                 (Revealed once everyone has tried)
Revealed ──RevealHeld (timer, 5 s)──► Picking, or the next round / final / GameOver
```

New phases and fields (hosted games never enter them):

| Phase      | Holds                                                                   | Timer                                   |
| ---------- | ----------------------------------------------------------------------- | --------------------------------------- |
| `Typing`   | `responderId`, `stake`, `solo`, `attempts`, `closesAt`                  | `board:answer`, `ANSWER_WINDOW_MS` 20 s |
| `Checking` | the above + `response`, `requestId`                                     | `board:judge`, 8 s                      |
| `Voting`   | the above + `voters`, `votes: { playerId, accept }[]`, `closesAt`       | `board:vote`, `VOTE_WINDOW_MS` 15 s     |
| `Revealed` | + `verdict?: { playerId, response, correct, by, tally? }`, `holdsUntil` | `board:continue`, `REVEAL_HOLD_MS` 5 s  |

New actions:

- **Contestants:** `SubmitAnswer { text }`, only from the responder; `Vote { accept }`, only from
  a voter, once.
- **Service:** `JudgeAnswered { id, verdict }`.
- **Clock:** `AnswerClosed`, `JudgeTimedOut`, `VotesClosed`, `RevealHeld`, each carrying its
  deadline the way timers do today.

`Unanswered` is skipped: with no one to press Reveal, the answer is shown at once. The existing
`judge(state, correct)` does the scoring for every verdict, so the points are the same as in the
hosted game.

### Gifts and bids

They already work without a host: the player in control (`chooserId`) gifts, and bids close on
their own timer. The only change is that the winner types the answer (`Typing` with
`solo: true`) instead of saying it aloud. When the round's last cell is a gift or a bid, the
player in control still decides (PR #423 opens that cell for them).

### The final

`FinalWagers` and `FinalAnswers` stay as they are. `FinalJudging` checks every response the same
way. Matches are settled at once. One judge request per remaining response goes out together;
`unsure` responses are voted on one at a time, in the current order (fewest points first), by
every player except the finalist whose answer it is. `FinalJudging` gains `pending` (the response
being voted on) and `votes`. Its clocks are `board:judge` and `board:vote`.

## What each role sees

Without a host, no phone shows the answer until the question is revealed. That includes the
creator's phone, because the creator plays. `view/project.ts` drops `hostAnswer` when the game
is not hosted.

### Phone

| Phase    | The player in question                                                                                                                                      | Everyone else                                                                                                                         |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Setup    | creator: the set, the host control, **Begin** in the docked `ActionBar`                                                                                     | "Waiting for «name» to start"                                                                                                         |
| Picking  | chooser: the grid, tappable                                                                                                                                 | the grid, read-only; "«name» is picking"                                                                                              |
| Reading  | the question text (nobody reads it aloud) and the buzzer, shut, with its countdown                                                                          | same                                                                                                                                  |
| Buzzing  | the live buzzer                                                                                                                                             | same; a player who already tried sees "You answered"                                                                                  |
| Typing   | responder: the question, the quiz's typed-answer field (`text-input-control`), **Answer** in the docked `ActionBar` (PR #416) with the clock; Enter submits | "«name» is answering" and the clock                                                                                                   |
| Checking | "Checking your answer…" with what they typed                                                                                                                | "Checking «name»'s answer: «response»"                                                                                                |
| Voting   | responder: "The table decides", the tally so far without names                                                                                              | voter: the question, the right answer, the response; **Accept** / **Reject** in the `ActionBar` (Reject quieter); a haptic on the tap |
| Revealed | the answer, the verdict (✓ +300 / ✗ −300) and how it was reached ("exact", "AI", "vote 3:1")                                                                | same                                                                                                                                  |
| Gifting  | chooser: the player list (as today)                                                                                                                         | "«name» is handing the question over"                                                                                                 |
| Bidding  | as today                                                                                                                                                    | as today                                                                                                                              |
| Final    | wagers and answers as today; votes on close calls as in Voting                                                                                              | same                                                                                                                                  |

- The creator has a room menu with **End round** and **Play again**, confirmed with the system
  dialog, Cancel included.
- The `ActionBar` and the typed-answer field come from PR #416, which is still open. The phone
  PR waits for it.

### TV (`games/board/src/big-screen`)

Everything is built from the existing primitives; no new primitive is needed.

| Phase    | The screen                                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------------------ |
| Reading  | `Play`: `Heading` (theme · value, timer puck to the buzzers), the question large                                         |
| Buzzing  | same, footer line "Buzz now!", `Tokens` lit for the players who already tried                                            |
| Typing   | same, footer "«name» is answering", the puck counts `ANSWER_WINDOW_MS`                                                   |
| Checking | the question, a `Placard` with the typed response, line "Checking…"                                                      |
| Voting   | the question, a `Placard` with the response, `Tokens` lit as votes arrive (no names per vote), the puck                  |
| Revealed | the question, a `Placard` with the right answer, the verdict line ("«name» ✓ +300 · AI" / "✗ −300 · vote 1:3"), `Awards` |

The typed response appears only once it is submitted, never keystroke by keystroke.

## Pull requests

1. **Engine** (`games/sdk`, `games/board`):
   - `Step.requests`, `Actor.Service`, host role from settings;
   - `aliases`, matching, the new phases, actions and timers, and the projections;
   - machine tests for every arrow above, and property tests that a game without a host always
     reaches `GameOver` with random players and random verdicts.
2. **Server judge**:
   - `judgeAnswer` in `server/ai`, tested on a fake model: schema, `unsure` on a parse failure,
     no call on a match;
   - `AnswerJudge` in `server/room/contract`; the room host applies `JudgeAnswered` (tested on
     the DO SQLite harness);
   - quota `judge-answer`;
   - a playtest of a game without a host: a match, AI yes/no, and an unsure answer settled by
     vote. It uses a fake judge Layer in the local worker.
3. **Web phone UI** (after #416):
   - the host control at setup, `Typing`, `Checking`, `Voting`, the verdict on `Revealed`, and
     the creator's menu;
   - component tests, and before/after screenshots for ux-qa.
4. **TV display**: the big-screen projections for the new phases, screen tests, and the web and
   tvOS renderers checked in the visual audit.

## Open questions for the owner

- Tie or empty vote: the answer is **accepted** (benefit of the doubt). Should it be rejected
  instead?
- `ANSWER_WINDOW_MS` 20 s, `VOTE_WINDOW_MS` 15 s, `REVEAL_HOLD_MS` 5 s: are these right for a
  party?
- Should the room's creator be able to override a verdict (a "correct after all" button)? This
  spec says no: it would bring the host back.
