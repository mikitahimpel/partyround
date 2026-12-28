import { enamel, gameColors, type GameColorKey, type GameColors, toHex } from "@partyround/tokens";

/**
 * The game tokens, drawn from the colour tokens, and the PartyRound logo, drawn as SVG. They
 * are the source of `assets/marks` (scripts/build-marks.sh): SVG for the web, WebP for the TV,
 * and the logo and its parts for the store art and the app icons. Everything sits in a 128×128
 * box and takes its light from the top left, like the 3D props: highlights up and left, shade
 * down and right, and a soft contact shadow under the object.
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

/**
 * The PartyRound logo keeps the site's original mark exactly: a dark rounded tile with three
 * circles of radius 9.7 at (32, 32), (49.3, 32) and (40.6, 47.5) in a 64 box, coral, cyan and
 * yellow, the yellow one in front. Here it is drawn twice as large and given volume in the
 * enamel material: each circle is a glossy dome lit from the top left with a soft shadow on
 * the tile, and the tile has a faint bevel.
 */
type Dome = {
  readonly id: string;
  readonly cx: number;
  readonly cy: number;
  /** Light, base, shade and the edge turned away from the light. */
  readonly tones: readonly [string, string, string, string];
};

const DOME_RADIUS = 19.4;

// Drawn in this order, so the yellow dome overlaps the other two as in the original.
const DOMES: ReadonlyArray<Dome> = [
  { id: "coral", cx: 64, cy: 64, tones: ["#ffa686", "#ff6a3d", "#e04a1d", "#a7330f"] },
  { id: "cyan", cx: 98.6, cy: 64, tones: ["#86def0", "#23b7d2", "#178fa8", "#0c6477"] },
  { id: "yellow", cx: 81.2, cy: 95, tones: ["#fff1b8", "#f5d75c", "#d6b22e", "#9f7f13"] },
];

const TILE_RADIUS = 32.8;
const TILE_TONES = { light: "#1d1d25", base: "#101014", shade: "#09090c" } as const;

function tileDefs(): string {
  return `
    <linearGradient id="tile" x1="0" y1="0" x2="0.6" y2="1">${stops(
      [0, TILE_TONES.light],
      [0.5, TILE_TONES.base],
      [1, TILE_TONES.shade],
    )}</linearGradient>
    <linearGradient id="bevel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.16"/>
      <stop offset="0.3" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
}

function domeDefs({ id, tones }: Dome): string {
  return `
    <radialGradient id="${id}" cx="0.36" cy="0.3" r="0.78">${stops(
      [0, tones[0]],
      [0.45, tones[1]],
      [0.85, tones[2]],
      [1, tones[3]],
    )}</radialGradient>`;
}

function dome({ id, cx, cy }: Dome): string {
  const glintX = cx - 6.5;
  const glintY = cy - 8;
  return `
  <ellipse cx="${cx + 3}" cy="${cy + 7}" rx="${DOME_RADIUS}" ry="${DOME_RADIUS * 0.8}" fill="#000"
    opacity="0.55" filter="url(#contact)"/>
  <circle cx="${cx}" cy="${cy}" r="${DOME_RADIUS}" fill="url(#${id})"/>
  <ellipse cx="${glintX}" cy="${glintY}" rx="6.5" ry="4.2" fill="#fff" opacity="0.6"
    transform="rotate(-30 ${glintX} ${glintY})"/>`;
}

function tile(cornerRadius: number): string {
  return `<rect width="128" height="128" rx="${cornerRadius}" fill="url(#tile)"/>`;
}

// The light catching the tile's top edge; left out where a platform stretches the tile.
function bevel(cornerRadius: number): string {
  return `
  <rect x="1" y="1" width="126" height="126" rx="${Math.max(cornerRadius - 1, 0)}" fill="none"
    stroke="url(#bevel)" stroke-width="2"/>`;
}

const brandDefs = () =>
  tileDefs() + DOMES.map(domeDefs).join("") + softShadowFilter("contact", 2.6);

/** The parts of the logo, so the Apple TV icon can stack them as parallax layers. */
export type BrandLayer = "tile" | "back-domes" | "front-dome";

const DOMES_BEHIND = DOMES.slice(0, 2);
const DOME_IN_FRONT = DOMES.slice(2);

/** One layer of the logo; the tile layer is square so a platform mask can round it. */
export function brandLayerSvg(layer: BrandLayer): string {
  const body =
    layer === "tile"
      ? tile(0)
      : (layer === "back-domes" ? DOMES_BEHIND : DOME_IN_FRONT).map(dome).join("");
  return svg(brandDefs(), body);
}

/** The PartyRound logo; `square` drops the tile's corners for icons the platform masks. */
export function brandMarkSvg({ square = false }: { readonly square?: boolean } = {}): string {
  const cornerRadius = square ? 0 : TILE_RADIUS;
  return svg(brandDefs(), tile(cornerRadius) + bevel(cornerRadius) + DOMES.map(dome).join(""));
}

export function markSvg(name: MarkName): string {
  return name === "partyround" ? brandMarkSvg() : gameMarkSvg(name);
}
