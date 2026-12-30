# Visual audit

Opens every web page and game phase in Chromium (Playwright) at 360, 390 and 430px (touch) and
1440px, in English and Russian, light and dark, and measures the layout. A problem not in
`baseline.json` fails the run; `.github/workflows/visual-audit.yml` runs it on changes to the web
app, the design system, tokens, client or games, and uploads `report/` (a `report.json` and
screenshots with the failing elements outlined) as the `visual-audit` artifact.

## What it checks (`src/in-page.ts`)

| Rule                    | Fails when                                                                        |
| ----------------------- | --------------------------------------------------------------------------------- |
| `page-error`            | the page answers 4xx/5xx, throws, logs a console error or renders blank           |
| `horizontal-scroll`     | the page is wider than the window, or text/images run past its right edge         |
| `row-height`            | two controls (buttons, inputs, badges, capsules) side by side differ in height    |
| `text-inset`            | text in a rounded box is closer to its side than radius/2 (a capsule) or          |
|                         | max(radius, `--card-padding`) (any other block)                                   |
| `capsule-multiline`     | a block taller than one line keeps the capsule radius                             |
| `radius-not-concentric` | a rounded block inside another has a radius over the outer radius minus the gap   |
| `row-text-misaligned`   | a row's text in a card doesn't start where the card's title starts (±2px)         |
| `row-plate`             | a list item in a surface draws its own rounded plate (use `Row`)                  |
| `bare-text-action`      | a link or button is bare text (no fill, shadow, edge, underline or icon), or a    |
|                         | bare status sits in an action bar; nav, footer, menus and the logo are left alone |
| `field-lookalike`       | something that takes no input draws the field well                                |
| `surface-in-surface`    | a card-elevated element sits inside another                                       |
| `skeleton-shift`        | a skeleton's `main` columns differ in x or width from the page it stands in for   |
| `focus-ring-missing`    | Tab reaches an element with no outline or ring (390px, English, light)            |
| `focus-ring-clipped`    | the ring is cut by an ancestor's overflow or the window                           |
| `focus-ring-square`     | a square ring around a rounded control                                            |

## Where pages come from

- Game phases: the `/dev/room/<screen>` previews, read from the `/dev/room` index.
- Public pages and the other `/dev` previews: `src/routes.ts`.
- App pages (`/app/...`, `/join`): real data from the playtest stage,
  `pnpm --filter @partyround/cloudflare-playtest run serve` (the Worker in workerd with a host,
  a pack, a night, a lobby with three guests and a Board game in play). The audit starts it and
  the web app's Vite dev server itself, and signs in as the host.

## Running locally

Heavy (workerd, Vite and Chromium): only through maitred, and only for the pages a change
reaches.

```sh
maitred run partyround -- pnpm --filter @partyround/web-visual-audit run audit --changed-since origin/next
maitred run partyround -- pnpm --filter @partyround/web-visual-audit run audit --only dev/room/quiz
```

`--base-url http://localhost:5173` audits a dev server already running (public and `/dev`
pages only). After fixing problems, rewrite the baseline with
`pnpm --filter @partyround/web-visual-audit run baseline` (a full run) so fixed entries leave it.
