# Web App Rules

## Module Imports

Never import from module internals. Always import through the module's `index.ts`.

```ts
// WRONG — importing from module internals
import RoleCard from "$lib/modules/game/core/role-card.svelte";
import { playersOf } from "$lib/modules/game/core/room-players";

// CORRECT — import through submodule index
import { RoleCard, playersOf } from "$lib/modules/game/core";
```

Submodule paths are allowed — each submodule has its own `index.ts`:

- `$lib/modules/game/core` — room helpers (`playersOf`, `RoomLobby`, `RoomStage`) and shared
  components
- `$lib/modules/game/quiz` — quiz components and `QuizRoom` (binds the quiz session atoms)
- `$lib/modules/game/who-am-i` — who-am-i components and `WhoAmIRoom`
- `$lib/modules/game/board` — board components and `BoardRoom` (binds the board session atoms);
  `$lib/modules/game/board/name` holds only the game's names, for pages that print them
- `$lib/modules/game-catalog` — `gameCatalog`, the offered games in the registry's order with
  their names and public pages. Every list of games (quick create, create-room tiles, ⌘K, the
  library, public nav, landing cards, sitemap) maps over it and keeps only its own per-game copy
  in a table keyed by `GameModeId`; `game-lists.test.ts` checks each list against the registry
- `$lib/modules/game/guide` — a game's rules from its rulebook: `GameGuideRow` (the lobby's
  "How to play"), `GameRulesDialog`, `GuideRoles` and `RuleSections`
- `$lib/modules/room` — room components, `roomKeyOf` and `signalOf`
- `$lib/modules/display` — the `/display` TV dashboard (`DisplayScreen`, `DisplayShell`, the
  `screen/` renderer of every screen primitive, board projections) and the host's
  `PairDisplayDialog` and `PairRoomPicker`
- `$lib/modules/display/host` — the host's TV pieces alone (`PairDisplayDialog`, `PairRoomPicker`,
  `LinkTvPanel`), for pages rendered on the server: the big screen's services need a document
- `$lib/modules/auth` — auth forms and form-field drafts
- `$lib/modules/dashboard` — dashboard components
- `$lib/core` — credentials storage, auth action atoms, error messages
- `$lib/components/mark` — `Mark`, a game's enamel token or the PartyRound logo (SVGs in
  `static/images/marks`, built by `client/display/model/scripts/build-marks.sh`); game colours
  are the `--color-game-<id>*` tokens
- `$lib/components/prop` — `Prop`, a 3D prop from `static/images/props` in a slot of a fixed
  height (`--prop-slot-sm|md|lg|xl`), drawn to the same area whatever its proportions and stood
  on the slot's floor. Every prop picture goes through it. After adding or replacing a prop run
  `scripts/build-props.sh` (trims it, writes the WebP and `prop-sizes.ts`); which prop goes
  where is planned in `docs/props.md`
- `$lib/components/delayed-loading` — `DelayedLoading`, which holds a loading state back for
  `LOADING_REVEAL_DELAY_MS` so a fast load never flashes it; wrap every skeleton or
  `LoadingState` a page shows while its query is still `Initial`
- `$lib/components/layout` — page chrome primitives (`PublicStage` with its `PublicHeader` and
  `PublicFooter`, `PublicSection`, `BrandLockup`, `PublicKicker`, `DisplayTitle`, `DisplayCopy`,
  `PublicPanel`)
- `$lib/modules/command-palette` — `CommandPalette` (⌘K), its state machine and controller,
  `PaletteTrigger` (the header entry) and `JoinRoomTrigger`
- `$lib/modules/theme` — theme preference machine, `ThemeSwitcher`, and the server hook that
  renders `data-theme` on every route
- `$lib/modules/claude` — connecting Claude over MCP: `ClaudeOffer` (the quiet card on the
  Library and game night pages), `ClaudeChatScene`, `CopyField` and the `/claude` page's content
- `$lib/modules/landing` — public page sections (`PageHero`, `FeatureGrid`, `FaqSection`,
  `CtaBand`, …) and JSON-LD builders
- `$lib/modules/design-catalog` — the `/dev/design` sections
- `$lib/modules/dev-preview` — fixtures behind `/dev/room/[screen]`, one preview per room state
  (loading, lobby, every game phase); `/dev/dashboard?state=` previews the rooms list
- `@partyround/ui/<component>` — design-system components (`button`, `input`, `textarea`,
  `select`, `label`, `field`, `card`, `section`, `dialog`, `menu`, `toast`, `command`, `avatar`,
  `badge`, `segmented-control`, `kbd`, `skeleton`, `alert`, `empty-state`, `state-frame`,
  `action-bar`); every specimen is on `/dev/design`

## Component Architecture

- State lives in `@partyround/client-session` atoms (HTTP through `AtomHttpApi`, rooms through
  per-game session atoms); components read them with `fromAtom` and run actions with
  `useAtomAction` from `@partyround/atom-svelte`. Local `$state` holds form drafts only.
- Modules export building blocks (components and helpers)
- Pages compose building blocks — no business logic in pages
- Each game mode has its own game component (`WhoAmIGame`, `QuizGame`) that handles its phases internally

## Styles

Default to scoped `<style>` blocks on the component that owns the markup. Do not add new rules to `src/app.css`.

Design tokens come from `@partyround/tokens` (generated `tokens.css`, loaded through
`@partyround/ui/foundation.css`). Use the `--color-*`, `--text-<role>`, `--space-*`, `--radius-*`,
`--shadow-*`, `--duration-*` and `--ease-*` names; shadcn names such as `--accent` and
`--muted-foreground` are legacy aliases. Change a token in the package and run its `generate`
script, never in `app.css`.

The web and the Apple TV share one design source: surfaces stand on `--elevation-surface`,
`--elevation-raised`, `--elevation-face` and `--elevation-pressed` (light along the top edge and
a soft shadow below; never a border, divider or coloured bottom edge), the role radii
`--radius-surface`/`-hero`/`-row`/`-tile`/`-field`/`-capsule`, cream `--color-face` with
`--color-face-ink`, `--color-answer-1…4`, and a press of `--press-scale` (`--press-scale-row` for
rows) over `--duration-press`. The TV reads the same values from `nativeTokens`; the pieces share
names on both (`components`: stage, card, heroCard, capsule, answerTile, seat).

Sizes with a job have a component token in `@partyround/ui/foundation.css`; prefer it to the
primitive: `--control-height-*` and `--control-radius` for anything you tap or type in,
`--card-radius`/`--card-padding`/`--card-gap` for surfaces, `--field-gap`/`--form-gap` for forms,
`--page-*` for page insets and `--row-height` for list rows. Raised things take `--card-elevation`,
`--card-elevation-hero` or `--face-elevation`, never a border. Arrivals use `enter`/`exit` and
`staggerDelay` from `@partyround/ui/motion` (token springs, a crossfade under Reduce Motion);
a public page's sections arrive on scroll through `reveal` (`PublicSection` attaches it; mark
the pieces that follow one another `data-reveal`), and a link card's picture may lean toward
the pointer with `pointerParallax`; pressables shrink by `--press-scale` and release with `--press-release`. Build forms from
`Field`, cards from `Section`, blocks that load from `StateFrame` with `EmptyState`, page actions
with `ActionBar`, and a form card's own actions with `Section`'s `footer`.
`tools/style-lint` (in `pnpm vpr check`) holds every `.svelte` file here to this: padding,
margin, gap, height, radius, colour and shadow come from tokens; no border, divider or focus-ring
style outside `@partyround/ui`; no Tailwind size, colour, edge or shadow utility; no surface
(`Section`, `Card`, a lifted card) inside another surface; widths come from the page, so a grid
column shrinks (`minmax(0, 1fr)`, not `auto`, `max-content`, a bare `1fr` or a length) and no
`width`/`min-width` is a length (`min(100%, 32rem)` and `max-width` only cap); no words written
into markup (copy comes from `m.*`, brands and sample codes aside); no `window.confirm`, `alert`
or `prompt`. Old violations are counted per file in
`tools/style-lint/baseline.json`; a new one fails, and after a fix run
`pnpm --filter @partyround/style-lint baseline` so the count goes down with the code.

One surface per level, by construction: a card `Section` inside another draws no surface of its
own (it renders as a part, `data-variant="part"`), so groups inside a card are told apart by
headings and rhythm. Lines in a card are `Row`s; a value shown is a `Value`, never a field
lookalike; a chat field is a `Composer`; textareas grow with their text, with no resize handle.

`app.css` is reserved for:

- Element resets (`*`, `html`, `body`, form controls, links)
- `@font-face`, `@keyframes`, `prefers-reduced-motion`
- The page transition (`::view-transition-*`, started by `onNavigate` in the root layout)
- The `.font-clash` utility

When markup needs to be reused with the same styles, extract a small wrapper component that owns the styles, rather than introducing a shared global class. Examples: `PublicStage`/`PublicHeader`/`BrandLockup`/`PublicKicker`/`DisplayTitle`/`DisplayCopy`/`PublicPanel` (page chrome), `RoomFrame`/`RoomStatusBand` (room chrome), `GamePhase`/`GamePhaseHeader`/`PresenceRail` (game scaffolding), `StageLayout`/`SubmitBar` (quiz phases), `Alert`/`LoadingState` (status messages), `AuthPanel` (auth forms), `FaqCard` (landing pages), `AnswerOptionButton` (quiz controls), `RoomRowSkeleton` (dashboard loading state).

### Styling child components

Classes passed to a shadcn-style child component (e.g. `<Button class="...">`, `<Card.Root class="...">`) are applied to the child's root element, so the parent's scoped selector won't match without help. Use one of:

- `:global(.my-class)` inside the parent's `<style>` — preferred when the class is conceptually owned by the parent and only meaningful in this component tree. Styles are still bundled with the component (tree-shaken) — `:global` only opts out of the selector rewrite, not the bundling.
- A wrapper component that renders the child and owns the styles (e.g. `AnswerOptionButton` wrapping `Button`).

For descendant selectors that need to reach into a child component's rendered DOM (e.g. `[data-slot="card-header"]`), use the `:global(...)` modifier on the inner selector: `.parent :global([data-slot="card-header"])`.

## Visual audit

`platforms/web/visual-audit` opens every page and `/dev/room` preview at 360/390/430/1440px, in
both languages and themes, and fails CI on a layout problem not in its baseline (see its
`AGENTS.md`). A new game phase needs a `/dev/room` preview to be audited. Locally, run it only
through maitred and only for what a change reaches (`--changed-since origin/next`).

## Security

SvelteKit's CSRF origin check is off (`csrf.trustedOrigins: ["*"]` in `vite.config.ts`) so OAuth
clients can reach the token endpoint through `/api`. Do not add form actions or remote functions
without restoring it for them.

## Testing

- Use `@testing-library/svelte`.
- Game components take a projected model and callbacks as props; test them with plain props.
- For components that use atoms, render through `$lib/core/registry-scope.test-wrapper.svelte`
  with a registry from `makeTestRegistry`, which swaps the HTTP transport for a fake fetch.
- No import mocks of our own modules.
