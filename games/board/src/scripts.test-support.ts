import { Arbitrary, Result, Schema } from "effect";
import type { Actor } from "@partyround/game-sdk";
import { Board } from "./definition";
import { BoardAction } from "./schema/action";
import { questionAt } from "./machine/table";
import { BoardState } from "./schema/state";
import {
  act,
  actor,
  CLOCK,
  context,
  CONTESTANTS,
  HOST,
  PLAYERS,
  SERVICE,
  setup,
} from "./fixtures.test-support";

const MAX_SCRIPT_LENGTH = 80;
// Each scripted step moves the clock on, so lockouts expire and timers fall due.
const STEP_MS = 700;

const { cases } = BoardAction;
// Question sets are left out: a decoded set is checked by its own tests, and generating fifty
// questions per sample would dominate the run.
const RandomAction = Schema.Union([
  cases.Begin,
  cases.PickCell,
  cases.Gift,
  cases.Buzz,
  cases.PlaceBid,
  cases.PassBid,
  cases.Wager,
  cases.AnswerFinal,
  cases.Judge,
  cases.Reveal,
  cases.Continue,
  cases.EndRound,
  cases.JudgeFinal,
  cases.PlayAgain,
  cases.SubmitAnswer,
  cases.Vote,
]);

const Player = Schema.Literals(PLAYERS);
const Command = Schema.Union([
  Schema.TaggedStruct("Random", { player: Player, action: RandomAction }),
  Schema.TaggedStruct("Helpful", { player: Player, correct: Schema.Boolean }),
  Schema.TaggedStruct("Tick", {}),
]);
type Command = typeof Command.Type;

interface Move {
  readonly actor: Actor;
  readonly action: BoardAction;
}

const host = (action: BoardAction): Move => ({ actor: actor(HOST), action });

const service = (action: BoardAction): Move => ({ actor: SERVICE, action });

const firstOpenCell = (state: Extract<BoardState, { readonly _tag: "Picking" }>) => {
  for (let theme = 0; theme < 5; theme++) {
    for (let row = 0; row < 5; row++) {
      const played = state.table.played.some((cell) => cell.theme === theme && cell.row === row);
      if (!played) return { theme, row };
    }
  }
  return { theme: 0, row: 0 };
};

// A move the phase accepts, so scripts reach the late phases as well as the early ones.
const helpfulMove = (state: BoardState, player: string, correct: boolean): Move =>
  BoardState.match(state, {
    Setup: () => host(act.begin),
    Picking: (picking) => host(act.pick(firstOpenCell(picking))),
    Gifting: (gifting) =>
      host(act.gift(CONTESTANTS.find((id) => id !== gifting.table.chooserId) ?? "")),
    Bidding: () => ({ actor: actor(player), action: act.passBid }),
    Reading: () => ({ actor: actor(player), action: act.buzz }),
    Buzzing: () => ({ actor: actor(player), action: act.buzz }),
    Answering: () => host(act.judge(correct)),
    Typing: (typing) => {
      const answer = questionAt(typing.table, typing.cell)?.answer ?? "";
      return { actor: actor(typing.responderId), action: act.submit(correct ? answer : "Nope") };
    },
    Checking: (checking) => service(act.judged(checking.requestId, correct ? "yes" : "unsure")),
    Voting: () => ({ actor: actor(player), action: act.vote(correct) }),
    Unanswered: () => host(act.reveal),
    Revealed: () => host(act.continue),
    FinalWagers: () => ({ actor: actor(player), action: act.wager(0) }),
    FinalAnswers: () => ({ actor: actor(player), action: act.answerFinal("Bell") }),
    FinalJudging: (judging) => {
      const [requestId] = judging.requestIds ?? [];
      if (judging.ballot !== undefined) return { actor: actor(player), action: act.vote(correct) };
      if (requestId !== undefined) return service(act.judged(requestId, correct ? "no" : "unsure"));
      return host(act.judgeFinal(correct));
    },
    GameOver: () => host(act.playAgain),
  });

const tickMove = (state: BoardState): Move | undefined => {
  const clock = (action: BoardAction): Move => ({ actor: CLOCK, action });
  switch (state._tag) {
    case "Reading":
      return clock(cases.BuzzersOpen.make({ at: state.opensAt }));
    case "Buzzing":
      return clock(cases.BuzzWindowClosed.make({ at: state.closesAt }));
    case "Bidding":
      return clock(cases.BidsClosed.make({ at: state.closesAt }));
    case "FinalWagers":
      return clock(cases.WagersClosed.make({ at: state.closesAt }));
    case "FinalAnswers":
      return clock(cases.FinalAnswersClosed.make({ at: state.closesAt }));
    case "Typing":
      return clock(cases.AnswerClosed.make({ at: state.closesAt }));
    case "Checking":
      return clock(cases.JudgeTimedOut.make({ at: state.closesAt }));
    case "Voting":
      return clock(cases.VotesClosed.make({ at: state.closesAt }));
    case "Revealed":
      if (state.holdsUntil === undefined) return undefined;
      return clock(cases.RevealHeld.make({ at: state.holdsUntil }));
    case "FinalJudging":
      if (state.ballot !== undefined) {
        return clock(cases.VotesClosed.make({ at: state.ballot.closesAt }));
      }
      if (state.judgeClosesAt === undefined) return undefined;
      return clock(cases.JudgeTimedOut.make({ at: state.judgeClosesAt }));
    default:
      return undefined;
  }
};

const moveFor = (state: BoardState, command: Command): Move | undefined => {
  if (command._tag === "Tick") return tickMove(state);
  if (command._tag === "Helpful") return helpfulMove(state, command.player, command.correct);
  return { actor: actor(command.player), action: command.action };
};

/** Random play: any player's action, a move the phase accepts, or the clock falling due. */
export const scripts = Arbitrary.array(Arbitrary.schema(Command), {
  maxLength: MAX_SCRIPT_LENGTH,
});

/** A game that will be played without a host, before it begins. */
export const hostlessSetup = (): BoardState =>
  Result.getOrThrow(
    Board.transition(setup(), { actor: actor(HOST), action: act.setHost("none") }, context()),
  ).state;

/** Plays a script from `start` and checks every state it reaches. */
export const everyStateHolds =
  (check: (state: BoardState) => boolean, start: () => BoardState = setup) =>
  (script: ReadonlyArray<Command>) => {
    let state = start();
    let now = context().now;
    for (const command of script) {
      now += STEP_MS;
      const move = moveFor(state, command);
      if (move !== undefined) {
        const result = Board.transition(state, move, context({ now }));
        if (Result.isSuccess(result)) state = result.success.state;
      }
      if (!check(state)) return false;
    }
    return true;
  };

/**
 * Plays a game without a host to its end: helpful moves with the given verdicts, the clock when
 * nothing helps. Returns the last state it reached.
 */
export const playHostless = (verdicts: ReadonlyArray<boolean>, maxSteps: number): BoardState => {
  let state = hostlessSetup();
  let now = context().now;
  for (let index = 0; index < maxSteps && state._tag !== "GameOver"; index++) {
    now += STEP_MS;
    const correct = verdicts[index % Math.max(1, verdicts.length)] ?? true;
    const player = PLAYERS[index % PLAYERS.length] ?? HOST;
    // A press while the question is read only locks the player out; the clock opens the buzzers.
    const helpful = state._tag === "Reading" ? undefined : helpfulMove(state, player, correct);
    const helped =
      helpful === undefined ? undefined : Board.transition(state, helpful, context({ now }));
    if (helped !== undefined && Result.isSuccess(helped)) {
      state = helped.success.state;
      continue;
    }
    const tick = tickMove(state);
    if (tick === undefined) continue;
    const ticked = Board.transition(state, tick, context({ now }));
    if (Result.isSuccess(ticked)) state = ticked.success.state;
  }
  return state;
};
