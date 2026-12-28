import { enamel, gameColors, type GameColorKey, type GameColors, toHex } from "@partyround/tokens";

/**
 * The game tokens and the PartyRound logo, drawn as SVG from the tokens. They are the source
 * of `assets/marks` (scripts/build-marks.sh): SVG for the web, WebP for the TV, and the logo
 * the store art places. Everything sits in a 128×128 box and takes its light from the top
 * left, like the 3D props: highlights up and left, shade down and right, and a soft contact
 * shadow under the object.
 */

export type MarkName = GameColorKey | "partyround";

export const markNames: ReadonlyArray<MarkName> = ["who-am-i", "quiz", "signal", "partyround"];

const VIEW_BOX = "0 0 128 128";

/**
 * How big the big screens draw a mark, in stage pixels (1920×1080). The token fills about 86%
 * of its box, so an eyebrow's mark stands a little taller than the eyebrow's capitals.
 */
export const stageMarkSize = {
  eyebrow: 36,
  brand: 48,
  countdown: 72,
} as const;

/** A glyph raised on a token face, painted with one fill. */
type Glyph = (paint: string, socket: string) => string;

// Glyph strokes are this thick in the 128 box: about 3.5 px when the token is 40 px wide.
const GLYPH_STROKE = 11;

const glyphs: Readonly<Record<GameColorKey, Glyph>> = {
  // A question mark: the role on your forehead that everyone sees but you.
  "who-am-i": (paint) => `
    <path d="M49 47a15 15 0 1 1 21.5 13.4c-4.6 2.3-6.5 5-6.5 10" fill="none" stroke="${paint}"
      stroke-width="${GLYPH_STROKE}" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="64" cy="86" r="7" fill="${paint}"/>`,
  // A buzzer: a dome on its socket, seen from a little above.
  quiz: (paint, socket) => `
    <ellipse cx="64" cy="80" rx="29" ry="9.5" fill="${socket}"/>
    <path d="M39 76c0-17 11-29 25-29s25 12 25 29c0 4.6-11.2 8-25 8s-25-3.4-25-8z"
      fill="${paint}"/>`,
  // A target: the secret word the room locks in, as on the Signal board.
  signal: (paint) => `
    <circle cx="64" cy="60" r="27" fill="none" stroke="${paint}" stroke-width="10"/>
    <circle cx="64" cy="60" r="10.5" fill="${paint}"/>`,
};

function svg(defs: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW_BOX}">
  <defs>${defs}
  </defs>${body}
</svg>
`;
}

function stops(...colors: ReadonlyArray<readonly [offset: number, color: string]>): string {
  return colors
    .map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`)
    .join("");
}

/** A blur for contact shadows, wide enough that the box never clips it. */
function softShadowFilter(id: string, blur: number): string {
  return `
    <filter id="${id}" x="-30%" y="-80%" width="160%" height="260%">
      <feGaussianBlur stdDeviation="${blur}"/></filter>`;
}

function tokenDefs(colors: GameColors): string {
  return `
    <linearGradient id="face" x1="0" y1="0" x2="0.35" y2="1">${stops(
      [0, toHex(colors.light)],
      [0.5, toHex(colors.base)],
      [1, toHex(colors.shade)],
    )}</linearGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1">${stops(
      [0, toHex(enamel.goldLight)],
      [0.45, toHex(enamel.gold)],
      [1, toHex(enamel.goldDeep)],
    )}</linearGradient>
    <linearGradient id="glyph" x1="0" y1="36" x2="0" y2="92" gradientUnits="userSpaceOnUse">${stops(
      [0, toHex(colors.partnerLight)],
      [0.55, toHex(colors.partner)],
      [1, toHex(colors.partnerShade)],
    )}</linearGradient>
    <radialGradient id="gloss" cx="0.3" cy="0.18" r="0.55">
      <stop offset="0" stop-color="#fff" stop-opacity="0.5"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>${softShadowFilter(
        "contact",
        3.2,
      )}`;
}

/**
 * A game's enamel token: a navy base, a gold rim, a glossy face in the game's colour and its
 * glyph raised in the partner colour, with the glyph's own shadow below it.
 */
export function gameMarkSvg(game: GameColorKey): string {
  const colors = gameColors[game];
  const glyph = glyphs[game];
  const deep = toHex(colors.deep);
  return svg(
    tokenDefs(colors),
    `
  <ellipse cx="66" cy="119" rx="48" ry="6.5" fill="#000" opacity="0.55" filter="url(#contact)"/>
  <rect x="9" y="17" width="110" height="102" rx="31" fill="${toHex(enamel.base)}"/>
  <rect x="9" y="9" width="110" height="104" rx="31" fill="url(#rim)"/>
  <rect x="15.5" y="15.5" width="97" height="91" rx="25" fill="${deep}"/>
  <rect x="15.5" y="14" width="97" height="90" rx="25" fill="url(#face)"/>
  <rect x="15.5" y="14" width="97" height="90" rx="25" fill="url(#gloss)"/>
  <g transform="translate(0 3)" opacity="0.55">${glyph(deep, deep)}</g>
  <g>${glyph("url(#glyph)", deep)}</g>`,
  );
}

type Marble = { readonly cx: number; readonly cy: number; readonly game: GameColorKey };

// The two back marbles first, so the front one overlaps them.
const MARBLES: ReadonlyArray<Marble> = [
  { cx: 43, cy: 46, game: "who-am-i" },
  { cx: 85, cy: 46, game: "signal" },
  { cx: 64, cy: 82, game: "quiz" },
];
const MARBLE_RADIUS = 24;

function marbleDefs(marble: Marble): string {
  const colors = gameColors[marble.game];
  return `
    <radialGradient id="${marble.game}" cx="0.34" cy="0.3" r="0.78">${stops(
      [0, toHex(colors.light)],
      [0.42, toHex(colors.base)],
      [0.85, toHex(colors.shade)],
      [1, toHex(colors.deep)],
    )}</radialGradient>`;
}

function marble({ cx, cy, game }: Marble): string {
  const glintX = cx - 8;
  const glintY = cy - 10;
  return `
  <ellipse cx="${cx + 3}" cy="${cy + MARBLE_RADIUS}" rx="19" ry="4.5" fill="#000" opacity="0.5"
    filter="url(#contact)"/>
  <circle cx="${cx}" cy="${cy}" r="${MARBLE_RADIUS}" fill="url(#${game})"/>
  <ellipse cx="${glintX}" cy="${glintY}" rx="8.5" ry="5.5" fill="#fff" opacity="0.55"
    transform="rotate(-30 ${glintX} ${glintY})"/>`;
}

/** The PartyRound logo: one glossy marble per game, gathered into a round. */
export function brandMarkSvg(): string {
  return svg(
    MARBLES.map(marbleDefs).join("") + softShadowFilter("contact", 2.4),
    MARBLES.map(marble).join(""),
  );
}

export function markSvg(name: MarkName): string {
  return name === "partyround" ? brandMarkSvg() : gameMarkSvg(name);
}
