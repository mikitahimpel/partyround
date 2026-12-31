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
| `horizontal-scroll`     | an element in `main` ends past the window's right edge, outside any clipping      |
|                         | ancestor that itself ends inside the window (`html` clips, so scrollWidth can't)  |
| `long-word-overflow`    | the same at 360px after a 50-letter word is appended to every h1–h3 and p         |
| `row-height`            | two controls (buttons, inputs, badges, capsules) side by side differ in height    |
| `text-inset`            | in a capsule, text is inside the curve at its own height,                         |
|                         | r − √(r² − (r − d)²); in any other rounded block it is closer to the side than    |
|                         | its radius, and in a card (raised surface) than `--card-padding` too. A short     |
|                         | glyph in a circle (initials) and visually hidden text are exempt                  |
| `capsule-multiline`     | a block taller than one line keeps the capsule radius                             |
| `radius-not-concentric` | a rounded block set inside the outer curve (gap < outer radius) has a radius over |
|                         | the outer radius minus the gap                                                    |
| `row-text-misaligned`   | a card row's text (header with a mark) or leading edge (without) is off the title |
| `row-plate`             | a row (list item, `Row`, or a row-tall line of text) in a surface draws a plate   |
| `bare-text-action`      | a link or button is bare text (no fill, shadow, edge, underline or icon); nav,    |
|                         | footer, menus, the logo, segmented-control parts and catalog specimens are exempt |
| `bare-status-in-bar`    | status text ("waiting for 1 more") beside actions is not part of one material     |
|                         | bar, leading the buttons on their line or stacked above them (the status block,   |
|                         | all its lines, is measured); bare status next to buttons on the page              |
| `row-items-not-centred` | a chip, badge or button in a row (flex or grid) sits more than 2px off the centre |
|                         | line of the one-line text beside it (a card title and its trailing chip)          |
| `empty-bar`             | a bar (action bar, or a pinned material bar) holds one control and its content    |
|                         | spans under a quarter of the bar's width, or an action bar holds no control       |
| `header-slot-budget`    | on a phone the page header holds more than three controls beside the brand        |
| `text-truncated`        | a heading or segmented label is cut short, or a cut name shows under 8 characters |
| `plural-text`           | an English page shows a count of one with a plural noun ("1 games")               |
| `small-prose`           | a paragraph, list item or definition of a sentence or more is under 14px          |
| `heading-tops-differ`   | cards side by side in one row start their headings more than 2px apart            |
| `grid-orphan`           | the last row of a wrapping grid does not start in its first column                |
| `tap-target`            | on a touch screen a control's hit area (with an absolute ::before/::after) is     |
|                         | under 44px either way; a link inside a sentence is exempt                         |
| `field-lookalike`       | something that takes no input draws the field well, or shows text on a fill at    |
|                         | the field radius; a value with a label is a `Value` (`@partyround/ui/value`)      |
| `surface-in-surface`    | a card-elevated element sits inside another                                       |
| `skeleton-shift`        | a skeleton differs from the page it turns into (`SKELETON_PAIRS` in routes.ts):   |
|                         | `main`'s columns (count, x, width), the room band (x, width), the first row or    |
|                         | library tile (x, width, height)                                                   |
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

Text runs a pixel or two wider in Chromium on Linux (CI) than on macOS, so a finding on the edge
of a rule can show in one and not the other. Recount the baseline from CI, not the Mac: every run
writes the baseline it would produce to `report/baseline.json` in the `visual-audit` artifact;
copy that over `baseline.json`
(`gh run download <run> -n visual-audit -D /tmp/va && cp /tmp/va/baseline.json …`).

`--base-url http://localhost:5173` audits a dev server already running (public and `/dev`
pages only). After fixing problems, rewrite the baseline with
`pnpm --filter @partyround/web-visual-audit run baseline` (a full run) so fixed entries leave it.
