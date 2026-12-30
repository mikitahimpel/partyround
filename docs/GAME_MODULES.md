# Game modules

> The target layout, where games move to `games/` and draw through screen primitives, is in
> [architecture.md](architecture.md).

Every PartyRound game is a package under `games/<name>`. It exports one `GameDefinition`:
pure functions and Effect schemas, with no I/O, no clock and no randomness of its own. The room
Durable Object (`platforms/cloudflare/worker/src/room-do.ts`, with the host in
`server/room/live/src/host`) is a host. It stores the state, delivers messages,
fires timers and sends each player their own view. It knows nothing about any specific game.

```
games/
  core/       @partyround/game-sdk   contract, room lifecycle, protocol, timers, test helpers
  who-am-i/   @partyround/game-who-am-i
  quiz/       @partyround/game-quiz
  board/      @partyround/game-board    a board of themes, buzzers, a host who judges, a final
  registry/   @partyround/games       mode id → definition
```

## The contract

```ts
export const MyGame = defineGame({
  id: "my-game", // must be a GameModeId
  minPlayers: 2,
  schemas: { config, state, action, event, playerView, displayView },
  initial: (config, context) => state,
  transition: (state, intent, context) => Result<Step, Rejected>,
  projectPlayer: (state, playerId) => playerView,
  projectDisplay: (state) => displayView,
});
```

- **Schemas** describe everything that crosses a boundary. The host uses them to persist state,
  decode client messages and encode server messages. Make `state`, `action` and `event`
  `Schema.TaggedUnion`s so phases and moves are explicit.
- **`initial`** builds the first state from the room's config. `context.players` lists the online
  seats when the countdown ends.
- **`transition`** is the whole game. It receives an `Intent` (`actor` plus `action`) and returns
  either `step(state, events, timers)` or `reject(reason, message)`. Dispatch on the phase and
  the action with `Match`. A rejection goes back only to the sender, as a typed `Rejected`
  message. The state does not change.
- **`context`** carries `now` (ms) and a `seed`. Use `seededRandom(context.seed)` and `shuffle`
  from game-core and never `Math.random` or `Date.now`, so that every transition can be replayed
  in tests.
- **`projectPlayer`** decides what each player may see: hide other players' secrets and the
  correct answers. **`projectDisplay`** is the spectator view. Players never receive raw state.

The actor is `Player { playerId, role }` (`role` is `host` or `guest`) or `Timer {}`. Use
`isHost(actor)` for host-only moves.

## The room around a game

game-core runs the room lifecycle as its own machine (`transitionRoom`):
`Lobby → Starting → Playing → Finished`. Seating, readiness, the host's start, the start
countdown, reconnects and ending the game are handled there, not in games. A game sees only
`Play` inputs while the room is `Playing`, and only from seated, online players or its own timers.

## Timers are data

A game never sets a timeout. To act later it returns a timer command in its step:

```ts
const reveal = schedule("my-game:reveal", context.now + REVEAL_MS, { _tag: "Reveal" });
return step(state, events, [reveal]);
// later, or on an early answer:
return step(state, events, [cancel("my-game:reveal")]);
```

The host stores pending timers with the room, sets the Durable Object alarm to the earliest one
and feeds the action back into `transition` when it falls due, with a `Timer` actor. Ids are
per game, so prefix them with the game id. The room's countdown uses the same mechanism.

## Protocol

The client sends `ClientMessage`: `Room { command: Ready | Start | End }` or
`Game { action }`. The server sends `ServerMessage`: `Snapshot { room }` (that player's
projected room), `Event { event }`, or `Rejected { reason, message }`. All of it is built from
the game's schemas (`makeClientMessageSchema`, `makeServerMessageSchema`), so the WebSocket
carries no untyped payloads. Unknown tags and extra fields are rejected.

## Displays

A display (the TV dashboard, or a browser at `/display`) watches a room without a seat. It
registers with `POST /displays` and shows the short pairing code it gets back; the room's host
sends that code to `POST /rooms/:code/displays`, and the display learns it is paired by polling
`GET /displays/:displayId`. Pairing is a state machine
(`Unpaired { code, expiresAt } | Paired { roomCode } | Expired | Revoked`): a code lives ten
minutes and pairs once, and the host can revoke a display with
`DELETE /rooms/:code/displays/:displayId`.

A paired display opens `/ws/room/:code/display?displayId=…&token=…` and receives
`DisplayEvent`s (`makeDisplayEventSchema`): `Snapshot { view }`, where `view` is the room
projected with the game's `projectDisplay` plus `timerEndsAt` (the next pending timer), and
`Revoked`, after which the socket closes with `DISPLAY_REVOKED_CLOSE_CODE`. Displays never
receive game events, so `projectDisplay` is the only thing that decides what a TV shows. It is
watched by every player at once: show nothing a player may not see.

On the client, `@partyround/client-session` holds both halves without a UI framework, so the
web and the TV app share them. `displayPairingAtom` runs the pairing loop (register, poll the
code, renew an expired one, resume stored credentials from `storedDisplayAtom`) through a pure
pairing machine. `makeDisplaySessionAtoms(game)` opens a game's display socket and folds
`DisplayEvent`s through `DisplaySessionMachine` into `Waiting | Showing { view } | Revoked`; `client/display/screen` builds one per
registered game from `bigScreens`. The web renders them
at `/display` (`$lib/modules/display`); the host pairs and revokes screens from the room's TV
button, or from `/app/pair?code=…`, which the pairing QR code opens.

Each game describes its big screen in `games/<name>/src/big-screen` as a `BigScreen`
(`@partyround/game-sdk/screen`): title, eyebrow, a `StageScreen` built from the screen
primitives for every view, standings, pictures to preload and demo beats. It is plain data,
tested in Node. `client/display/screen` (`@partyround/client-display`) projects the live session
onto `TvScreen`; the web `/display` and the Apple TV draw any `StageScreen` with their one
renderer each, so no game has a view of its own on either. See
[architecture.md](architecture.md#screen-primitives) for the catalog.

## Adding a game

1. Add the id to `GameModeId` in `contracts/schema/src/domain/game-state.ts`.
2. Create `games/<name>` (copy `package.json` and `tsconfig.json` from `who-am-i`) with
   `schema.ts`, `transition.ts`, `view.ts`, `definition.ts` and `index.ts`. It may import only
   `@partyround/game-sdk` and `@partyround/schema`.
3. Register it in `games/registry/src/games.ts`. The registry is checked against `GameModeId`,
   so a missing or mismatched entry is a type error. Tests under `games/*/src` are picked up by
   the `games` project, and its `typecheck` script by `pnpm vpr typecheck`.
4. On the web, add the game to `platforms/web/app/src/lib/modules/game/registry.ts` with its
   screens under `platforms/web/app/src/lib/modules/game/<name>`.
5. For the big screen, export a `BigScreen` from `games/<name>/src/big-screen` (copy
   `who-am-i`'s) and add one line to `bigScreens` in `games/registry/src/big-screens.ts`. The
   display opens the game's session and draws its views from that table; neither the client
   nor a platform needs a change. A moment the catalog cannot express needs a new primitive,
   drawn by both renderers.
6. Write `games/<name>/src/rulebook.ts` with `defineRulebook`, in English and Russian, and add
   it to `games/registry/src/rulebooks.ts`. It is the game's only rules text: the room's "How
   to play" card and its full rules, the game's public page and Claude (MCP) all read it, so
   when a change alters how the game plays, change the rulebook in the same pull request.
7. Ship one built-in pack per language (`games/<name>/src/packs.ts`, listed in
   `games/registry/src/built-in-packs.ts`), so a new host can play the game before writing a
   pack. Every account's Library and the night builder offer it.

The server needs no change.

## Testing a game

Games are pure, so the tests call `transition` directly:

- A table test of every phase × action pair: what happens or which `Rejected` comes back.
- View tests that check `projectPlayer` hides what it should.
- A display privacy test (`display-privacy.test.ts`) that generates any state with
  `Arbitrary.schema` and checks the encoded display message (`displayWireFor`, `wireKeys`,
  `wireStrings` from `@partyround/game-sdk/testing`) carries no secret field or value.
- Property tests with `assertProperty` from `@partyround/game-sdk/testing` that run random
  action sequences, for example to show that state round-trips through its schema or that a
  player's view never shows their own secret.

`Counter` in `@partyround/game-sdk/testing` is a minimal game for testing the room machine
and the host. `server/room/live/src/host/ws-handler.test.ts` plays full rounds through
the host with an in-memory SQLite database and `TestClock`.
