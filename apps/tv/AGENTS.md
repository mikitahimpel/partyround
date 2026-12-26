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
- `src/display/display-mode.ts`: `Live | Demo`, switched through `displayModeAtom`. Nothing on
  screen offers the demo: hold Play/Pause on the pairing screen to start it, hold it again to
  leave, or start in it with `EXPO_PUBLIC_PARTYROUND_DISPLAY=demo`.
- `src/display/display-storage.ts`: display credentials in `Settings` (NSUserDefaults), seeded
  into `storedDisplayAtom` at start and kept whenever the pairing loop holds new ones.
- `src/games`: `game-models.ts` picks each game's title, header eyebrow and board from its TV
  model (pure); `tv-games.tsx` renders each `GameStage` with the game's own TV package
  (`@partyround/game-<id>-tv`).
- `src/room`: the room screen (header row from `room-header-model.ts`, one stage at a time,
  keyed by `stage-key.ts` so each new moment plays the stage transition), lobby, countdown and
  final standings. `src/screens`: pairing and the status screens (`status-looks.ts`).

## Design

The TV follows the approved 1920×1080 mockups (issue #140) and the website's 3D props:

- Palette, type sizes and the springs live in `@partyround/tv-ui` (`stageColors`, `stageType`,
  `stage/motion.ts`); every animation respects Reduce Motion.
- Every stage stands on a prop (`<Prop name box>`). Props ship once, in
  `packages/tv/ui/assets/props`, built by `packages/tv/ui/scripts/build-props.sh` from
  `apps/web/static/images/props`. Text printed on a prop sits on a face measured in
  `props/prop-faces.ts`; re-measure it when an image changes.
- Answers, standings, roles and words are `FacePill`s: cream (or dark) faces with a thick
  bottom edge in the answer or player colour. Player tokens carry the name under the token in
  the player's colour.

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
