# Game modules

> The target layout, where games move to `games/` and draw through screen primitives, is in
> [architecture.md](architecture.md).

Every PartyRound game is a package under `packages/games/<name>`. It exports one `GameDefinition`:
pure functions and Effect schemas, with no I/O, no clock and no randomness of its own. The room
Durable Object (`apps/server/src/room-do.ts`) is a host. It stores the state, delivers messages,
fires timers and sends each player their own view. It knows nothing about any specific game.

```
packages/games/
  core/       @partyround/game-core   contract, room lifecycle, protocol, timers, test helpers
  who-am-i/   @partyround/game-who-am-i
  quiz/       @partyround/game-quiz
  signal/     @partyround/game-signal   timed rounds, secret target, built-in and AI decks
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
pairing machine. `displaySessions[mode]` opens the display socket and folds `DisplayEvent`s
through `DisplaySessionMachine` into `Waiting | Showing { view } | Revoked`. The web renders them
at `/display` (`$lib/modules/display`); the host pairs and revokes screens from the room's TV
button, or from `/app/pair?code=…`, which the pairing QR code opens.

The Apple TV app (`apps/tv`) reads the same atoms through `@effect/atom-react`. Each game ships
its TV view as its own package, `packages/games/<name>/tv` (`@partyround/game-<name>-tv`): a
`TvGame` from `@partyround/tv-ui` with the stage drawn in the middle of the screen, the board for
the side rail and podium, and demo beats. Its `./model` entry (title, board, demo) has no
react-native import, so it is tested in Node.

## Adding a game

1. Add the id to `GameModeId` in `packages/shared/schema/src/domain/game-state.ts`.
2. Create `packages/games/<name>` (copy `package.json` and `tsconfig.json` from `who-am-i`)
   with `schema.ts`, `transition.ts`, `view.ts`, `definition.ts` and `index.ts`.
3. Register it in `packages/games/registry/src/index.ts`. The registry is checked against
   `GameModeId`, so a missing or mismatched entry is a type error.
4. Add the package to the typecheck list in the root `vite.config.ts`. Tests under
   `packages/games/*/src` are picked up by the `games` project.
5. On the web, map its views onto rows in `apps/web/src/lib/modules/game/core/room-rows.ts` and
   add its screens under `apps/web/src/lib/modules/game/<name>`. For the TV, add a session to
   `displaySessions` and a stage under `apps/web/src/lib/modules/display/stage`.
6. For the Apple TV, create `packages/games/<name>/tv` (copy it from `who-am-i/tv`), add a
   `GameStage` case in `apps/tv/src/display/tv-screen.ts`, an entry in `liveScreens`
   (`apps/tv/src/display/live-display.ts`) and a case in `apps/tv/src/games/tv-games.tsx`. The
   matches are exhaustive, so a missing case is a type error.

The server needs no change.

## Testing a game

Games are pure, so the tests call `transition` directly:

- A table test of every phase × action pair: what happens or which `Rejected` comes back.
- View tests that check `projectPlayer` hides what it should.
- A display privacy test (`display-privacy.test.ts`) that generates any state with
  `Arbitrary.schema` and checks the encoded display message (`displayWireFor`, `wireKeys`,
  `wireStrings` from `@partyround/game-core/testing`) carries no secret field or value.
- Property tests with `assertProperty` from `@partyround/game-core/testing` that run random
  action sequences, for example to show that state round-trips through its schema or that a
  player's view never shows their own secret.

`Counter` in `@partyround/game-core/testing` is a minimal game for testing the room machine
and the host. `apps/server/src/lib/modules/game/ws-handler.test.ts` plays full rounds through
the host with an in-memory SQLite database and `TestClock`.
