# Apple TV app

Expo (SDK 59) with `react-native-tvos` 0.89, aliased as `react-native`, and
`@react-native-tvos/config-tv`. It only displays a room: focus-engine navigation, no text entry.

## Layout

What a display shows is decided outside this app, in framework-free packages the web display
(`platforms/web/app/src/routes/display`) renders too:

- `@partyround/client-display` (`client/display/screen`): `TvScreen` with `RoomStage` and
  `GameStage`, the projections from `@partyround/client-session` atoms (`makeLiveScreenAtom`),
  the demo script, `DisplayMode`, credential storage over a `KeyValueStore`, the room header,
  lobby seats, finished scene and status looks.
- `@partyround/display-model` (`client/display/model`): boards, podium, clock, seats, palette,
  type scale, safe area and the props' measured faces.
- Each game's `BigScreen` (`games/<id>/src/big-screen`): title, eyebrow, standings, demo beats
  and its moments as screen primitives (`@partyround/game-sdk/screen`).

This app only draws them:

- `src/state/display-atoms.ts` builds the live screen, the mode switch and the TV's status
  looks from `src/config/app-config.ts`. Nothing on screen offers the demo: hold Play/Pause on
  the pairing screen to start it, hold it again to leave, or start in it with
  `EXPO_PUBLIC_PARTYROUND_DISPLAY=demo`.
- `src/display/settings-store.ts`: display credentials in `Settings` (NSUserDefaults).
- `src/games/game-stage-view.tsx` draws any game's `StageScreen` with `StageScreenView`
  (`@partyround/tvos-ui`, `src/screen`), the renderer of every screen primitive.
- `src/room`: the room screen, lobby, countdown and final standings. `src/screens`: pairing and
  the status screens.

## Design

The TV follows the approved 1920×1080 mockups (issue #140) and the website's 3D props:

- The stage palette, materials (top-edge light and soft shadow as `boxShadow`), radii, press and
  springs come from `nativeTokens` in `@partyround/tokens`, the same source as the web's
  `tokens.css`; `contracts/tokens/src/native/platforms.test.ts` checks both outputs agree.
  Components and states share the web's names (`components`: stage, card, heroCard, capsule,
  answerTile, seat). Type sizes live in `@partyround/display-model` (`stageType`), the
  Reanimated presets in `@partyround/tvos-ui` (`stage/motion.ts`); every animation respects
  Reduce Motion. The system font and system controls and dialogs stay tvOS's own.
- Each game has a colour pair (`gameColors` in `@partyround/tokens`) and an enamel token, and
  PartyRound its logo: the site's three circles on a dark tile, given volume. `<Mark name size>` draws them from
  `client/display/model/assets/marks`, built by
  `client/display/model/scripts/build-marks.sh` from `src/marks/marks.ts`; rerun it after
  changing a game colour. The header leads a game's label with its token and the brand with
  the logo.
- Every stage stands on a prop (`<Prop name box>`). Props ship once, in
  `client/display/model/assets/props`, built by
  `client/display/model/scripts/build-props.sh` from
  `platforms/web/app/static/images/props`. Text printed on a prop sits on a face measured in
  `client/display/model/src/prop-faces.ts`; re-measure it when an image changes.
- Pack pictures go through `StagePicture` (`@partyround/tvos-ui`), which reads the
  `PicturesProvider` set in `src/app.tsx` from `picturesFor` (`@partyround/client-display`):
  the API for a pack's pictures, the bundle for the demo's. The demo's sample pictures live in
  `client/display/model/assets/pictures` (SVG sources in `src`, WebP built by
  `client/display/model/scripts/build-pictures.sh`). A picture that fails draws nothing and
  the stage keeps its text.
- Answers, standings, roles and words are `FacePill`s: cream (or dark) faces with a thick
  bottom edge in the answer or player colour. Player tokens carry the name under the token in
  the player's colour.

## Config

Read at bundle time from `EXPO_PUBLIC_*` variables (`src/config/app-config.ts`):

- `EXPO_PUBLIC_PARTYROUND_WEB_URL`: the web origin for the pairing and join links. Defaults to
  `http://localhost:5173`, the web app under `pnpm dev`.
- `EXPO_PUBLIC_PARTYROUND_API_URL`: the API. Defaults to the web origin plus `/api`.
- `EXPO_PUBLIC_PARTYROUND_DISPLAY=demo`: start in the demo instead of pairing.

Release bundles (Xcode's Release configuration) also read `platforms/tvos/app/.env.production`:
production (`https://partyround.day`, API at `/api`) and always live, never the demo. Debug builds keep
localhost. `app.config.ts` holds the release identity: bundle id `app.partyround.tv`, team
`2666YPBJTB`, version `1.0.0`, `ITSAppUsesNonExemptEncryption = NO`, and the build number from
`PARTYROUND_TV_BUILD_NUMBER` (the release script sets it; `1` otherwise).

## Store art

`../release/store/src/*.svg` are the sources of the layered app icon (back, middle, front at
400×240, 800×480 and 1280×768; the 1280×768 stack is the App Store icon) and the Top Shelf
images (1920×720 and 2320×720, @1x and @2x). The icon is the 3D room and props from
`platforms/web/app/static/images/props` on the TV's ground; the Top Shelf adds the logo
(`platforms/web/app/static/images/brand-mark.svg`), so rebuild the marks first when it changes.
`platforms/tvos/release/store/build-store-assets.sh` (macOS, rsvg-convert and ffmpeg; run from the
repo root) renders them into `../release/store/images`, which is committed; `app.config.ts` hands
them to config-tv's `appleTVImages`, which writes them into the asset catalog on prebuild. The
back layer and the Top Shelf images are rendered opaque, as App Store validation requires.

## Commands

- `pnpm --filter tvos run native:prebuild`: generate `ios/` for tvOS (gitignored) and install pods.
- `pnpm --filter tvos run ios`: build and run on a tvOS simulator (needs a tvOS runtime).
- `pnpm --filter tvos run build`: Metro bundle (part of the gate's `pnpm -r build`).
- `nix run .#tv-testflight` (repo root): TestFlight release, below.
- Tests are the `tv` project in the root `vite.config.ts` (this app and `platforms/tvos/ui`);
  each game's big screen is tested in the `games` project, the display models in `display`.
  They cover logic, not rendering.

## TestFlight

Everything for a release lives in `platforms/tvos/release`: `tv-testflight.sh`, the key
references in `.env.testflight.pass`, and the store art.

```sh
nix run .#tv-testflight
```

The app runs, on the flake's Node, pnpm and CocoaPods,
`pp run --env-file platforms/tvos/release/.env.testflight.pass -- platforms/tvos/release/tv-testflight.sh`
(`pnpm --filter tvos release` does the same on whatever toolchain the shell has).
The script archives commit `HEAD` from a fresh detached worktree (`pnpm install
--frozen-lockfile`, `expo prebuild --clean` in `platforms/tvos/app`), signs automatically through
the App Store Connect API key (`-allowProvisioningUpdates` with `-authenticationKey*`), checks the
archive (build number, encryption flag, production URL in the bundle), then exports with `method
app-store-connect` and `destination upload`.

- `--build <n>` (`nix run .#tv-testflight -- --build <n>`) sets `CFBundleVersion`; the default is
  the UTC time as `YYMMDDHHMM`, so a later build always has a larger number. The marketing
  version comes from `app.config.ts`.
- The key comes only from the environment: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_CONTENT`
  (the `.p8`, base64). `platforms/tvos/release/.env.testflight.pass` holds their `pass://`
  references (the team-wide key in `PartyRound/TestFlight`, `docs/secrets.md`). The key file
  lives in the build folder only while the script runs.
- `pnpm --filter tvos release:unsigned` archives with `CODE_SIGNING_ALLOWED=NO` and uploads
  nothing; it needs no key.
- Logs and the archive go to `~/.local/state/partyround/testflight/<build>-<sha>/`; the last
  three builds are kept. One archive runs at a time.
