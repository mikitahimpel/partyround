# Apple TV app

Expo (SDK 59) with `react-native-tvos` 0.89, aliased as `react-native`, and
`@react-native-tvos/config-tv`. It only displays a room: focus-engine navigation, no text entry.

## Layout

- `src/display/tv-screen.ts`: `TvScreen`, everything the TV can show (pairing, revoked, room
  stages), with `RoomStage` and `GameStage` as tagged enums.
- `src/display/live-display.ts`: the live source. `liveScreenAtom` projects
  `displayPairingAtom`, `roomAtom` and the room mode's `displaySessions[mode].session` from
  `@partyround/client-session` through the pure functions in `project-screen.ts`. The TV never
  speaks the protocol itself.
- `src/display/demo`: the fixture source. `demoScript` plays pairing, a whole game of each mode,
  a dropped connection and a revoke on a loop; it needs no server.
- `src/display/display-mode.ts`: `Live | Demo`, switched through `displayModeAtom`.
- `src/display/display-storage.ts`: display credentials in `Settings` (NSUserDefaults), seeded
  into `storedDisplayAtom` at start and kept whenever the pairing loop holds new ones.
- `src/games/tv-games.tsx`: renders each `GameStage` with the game's own TV package
  (`@partyround/game-<id>-tv`) and picks its board.
- `src/screens`, `src/ui`: pairing, status, room (header, stage, side rail with join code and
  board), lobby, countdown and podium. Theme and primitives come from `@partyround/tv-ui`.

## Config

Read at bundle time from `EXPO_PUBLIC_*` variables (`src/config/app-config.ts`):

- `EXPO_PUBLIC_PARTYROUND_WEB_URL`: the web origin for the pairing and join links. Defaults to
  `http://localhost:5173`, the web app under `pnpm dev`.
- `EXPO_PUBLIC_PARTYROUND_API_URL`: the API. Defaults to the web origin plus `/api`.
- `EXPO_PUBLIC_PARTYROUND_DISPLAY=demo`: start in the demo instead of pairing.

## Commands

- `pnpm --dir apps/tv run native:prebuild`: generate `ios/` for tvOS (gitignored) and install pods.
- `pnpm --dir apps/tv run ios`: build and run on a tvOS simulator (needs a tvOS runtime).
- `pnpm --dir apps/tv run build`: Metro bundle (part of the gate's `pnpm -r build`).
- Tests are the `tv` project in the root `vite.config.ts` (this app, `packages/tv/*` and
  `packages/games/*/tv`). They cover logic, not rendering.
