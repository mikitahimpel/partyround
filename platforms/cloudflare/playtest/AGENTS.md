# Playtests

Headless playthroughs of every game against the real API Worker. Nothing here is a fake: the
Worker runs in workerd with local D1 and the room Durable Object
(`@partyround/cloudflare/local-worker`), and every phone and the TV connect the way the web app
does, through `RoomSocket` and `DisplaySocket` from `@partyround/client-session` and
`PartyRoundApi` over HTTP. No browser, no UI.

## Where things are

- `src/front-desk.ts`: HTTP as the web calls it: sign-up/sign-in (better-auth), rooms, guests,
  packs, game nights, TV pairing, archiving.
- `src/seat.ts`: one player's phone: their session, `until` a room state, `play`, `playRefused`,
  `drop` (a lost connection; `sit` again with the same key to reconnect).
- `src/screen.ts`: a paired TV's display session.
- `src/table.ts`: the Layer (sockets, fetch, target), gathering a table, start and end.
- `src/wire-screen.ts`: a TV socket that keeps every raw frame, whatever the game, to check
  what a screen is sent across games (protocol 1 against 2).
- `src/games/one-room.ts`: one room plays every game in a row through sessions, with an old
  paired TV (protocol 1) and a new one opened with the room's code (protocol 2).
- `src/games/<game>.ts`: one playthrough per game, as an Effect that fails with `PlaytestFailed`
  naming the step and what each participant last saw. `<game>.test.ts` runs it locally.
- `src/production.test.ts`: the Quiz playthrough against the live site (docs/operations.md).

## Running

- `pnpm --filter @partyround/cloudflare-playtest test`: boots one Worker
  (`src/local-worker.setup.ts`) and plays every game, about 20 seconds. The root `vp test` does
  not run them; `.github/workflows/playtest.yml` does, on changes that can reach a game.
- `pnpm --filter @partyround/cloudflare-playtest run serve` (`src/stage.ts`): the Worker with a
  host, a pack, a night, a lobby with three guests and a Board game in play, kept running; it
  prints the data as one JSON line. The web visual audit looks at the app through it.
- `pnpm --filter @partyround/cloudflare-playtest prod`: the production playtest; needs
  `PRODUCTION_WEB_URL`, `SMOKE_HOST_EMAIL` and `SMOKE_HOST_PASSWORD`
  (`pp run --env-file platforms/cloudflare/playtest/.env.playtest.pass -- ...`).

## Writing a playthrough

- Wait for state with `seat.until` / `screen.until`, never with sleeps: every move crosses the
  Durable Object and comes back as a snapshot.
- `play` settles when the room answers that very move (`Accepted`/`Rejected` with its request
  id), but other phones may not have the snapshot yet: wait for the state that follows on each.
  Check refusals with `playRefused`. `request-replies.test.ts` keeps that answer honest on a busy
  table.
- A dropped seat is gone; use the seat `sit` returns after reconnecting.
