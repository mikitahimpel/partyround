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

Release bundles (Xcode's Release configuration) also read `apps/tv/.env.production`: production
(`https://partyround.app`, API at `/api`) and always live, never the demo. Debug builds keep
localhost. `app.config.ts` holds the release identity: bundle id `app.partyround.tv`, team
`2666YPBJTB`, version `1.0.0`, `ITSAppUsesNonExemptEncryption = NO`, and the build number from
`PARTYROUND_TV_BUILD_NUMBER` (the release script sets it; `1` otherwise).

## Store art

`assets/store/src/*.svg` are the sources of the layered app icon (back, middle, front at
400×240, 800×480 and 1280×768; the 1280×768 stack is the App Store icon) and the Top Shelf
images (1920×720 and 2320×720, @1x and @2x). They place the website's props from
`apps/web/static/images/props` on the TV's ground. `assets/store/build-store-assets.sh` (macOS,
rsvg-convert and ffmpeg; run from the repo root) renders them into `assets/store/images`, which
is committed; config-tv's `appleTVImages` writes them into the asset catalog on prebuild. The
back layer and the Top Shelf images are rendered opaque, as App Store validation requires.

## Commands

- `pnpm --dir apps/tv run native:prebuild`: generate `ios/` for tvOS (gitignored) and install pods.
- `pnpm --dir apps/tv run ios`: build and run on a tvOS simulator (needs a tvOS runtime).
- `pnpm --dir apps/tv run build`: Metro bundle (part of the gate's `pnpm -r build`).
- `scripts/release/tv-testflight.sh`: TestFlight release, below.
- Tests are the `tv` project in the root `vite.config.ts` (this app, `packages/tv/*` and
  `packages/games/*/tv`). They cover logic, not rendering.

## TestFlight

```sh
pp run --env-file apps/tv/release/.env.testflight.pass -- scripts/release/tv-testflight.sh
```

The script archives commit `HEAD` from a fresh detached worktree (`pnpm install
--frozen-lockfile`, `expo prebuild --clean`), signs automatically through the App Store Connect
API key (`-allowProvisioningUpdates` with `-authenticationKey*`), checks the archive (build
number, encryption flag, production URL in the bundle), then exports with `method
app-store-connect` and `destination upload`.

- `--build <n>` sets `CFBundleVersion`; the default is the UTC time as `YYMMDDHHMM`, so a later
  build always has a larger number. The marketing version comes from `app.config.ts`.
- The key comes only from the environment: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_CONTENT`
  (the `.p8`, base64). `apps/tv/release/.env.testflight.pass` holds their `pass://` references
  (the team-wide key in `Memoxia/TestFlight`). The key file lives in the build folder only
  while the script runs.
- `--unsigned` archives with `CODE_SIGNING_ALLOWED=NO` and uploads nothing; it needs no key.
- Logs and the archive go to `~/.local/state/partyround/testflight/<build>-<sha>/`; the last
  three builds are kept. One archive runs at a time.
