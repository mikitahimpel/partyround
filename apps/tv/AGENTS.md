# Apple TV app

Expo (SDK 59) with `react-native-tvos` 0.89, aliased as `react-native`, and
`@react-native-tvos/config-tv`. It only displays a room: focus-engine navigation, no text entry.

## Layout

- `src/display`: the display protocol (`DisplayEvent`), screen states (`DisplayState`) and the
  pure `transition` machine. `DisplaySource` is the service the events come from.
- `src/display/display-source-layer.ts`: the one binding to swap. Today it is the fixture
  source, which plays `fixtures/fixture-script.ts` on a loop; the room socket replaces it.
- `src/state`: atoms. `displayStateAtom` folds the source's events through the machine; screens
  only read atoms.
- `src/games`: the per-game view slot. A game's public view (`GameDefinition.projectDisplay`) is
  tagged in `GameView` and drawn by its component in `game-view-slot.tsx`.
- `src/theme`: design tokens adapted for 3 m (type ×2, tvOS safe area, focus lift, springs).

## Commands

- `pnpm --dir apps/tv run native:prebuild`: generate `ios/` for tvOS (gitignored) and install pods.
- `pnpm --dir apps/tv run ios`: build and run on a tvOS simulator (needs a tvOS runtime).
- `pnpm --dir apps/tv run build`: Metro bundle (part of the gate's `pnpm -r build`).
- Tests are the `tv` project in the root `vite.config.ts`; they cover logic, not rendering.
