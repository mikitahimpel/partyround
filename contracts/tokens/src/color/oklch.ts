export type Oklch = {
  readonly l: number;
  readonly c: number;
  readonly h: number;
  readonly alpha: number;
};

type LinearRgb = readonly [red: number, green: number, blue: number];

const OPAQUE = 1;
const CSS_DECIMALS = 4;
const SRGB_LINEAR_LIMIT = 0.0031308;
const SRGB_LINEAR_SLOPE = 12.92;
const SRGB_GAMMA = 2.4;
const SRGB_OFFSET = 0.055;
const BYTE_MAX = 255;

export function oklch(l: number, c: number, h: number, alpha = OPAQUE): Oklch {
  return { l, c, h, alpha };
}

export function withAlpha(color: Oklch, alpha: number): Oklch {
  return { ...color, alpha };
}

function round(value: number): number {
  return Number(value.toFixed(CSS_DECIMALS));
}

export function toCss(color: Oklch): string {
  const channels = `${round(color.l)} ${round(color.c)} ${round(color.h)}`;
  if (color.alpha === OPAQUE) {
    return `oklch(${channels})`;
  }
  return `oklch(${channels} / ${round(color.alpha)})`;
}

function toOklab(color: Oklch): LinearRgb {
  const hueRadians = (color.h * Math.PI) / 180;
  return [color.l, color.c * Math.cos(hueRadians), color.c * Math.sin(hueRadians)];
}

// Matrices from Björn Ottosson's OKLab reference implementation.
function oklabToLinearSrgb([lightness, a, b]: LinearRgb): LinearRgb {
  const long = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ];
}

function gammaEncode(linear: number): number {
  if (linear <= SRGB_LINEAR_LIMIT) {
    return SRGB_LINEAR_SLOPE * linear;
  }
  return (1 + SRGB_OFFSET) * linear ** (1 / SRGB_GAMMA) - SRGB_OFFSET;
}

function toByteHex(channel: number): string {
  const clamped = Math.min(Math.max(channel, 0), 1);
  return Math.round(clamped * BYTE_MAX)
    .toString(16)
    .padStart(2, "0");
}

/** sRGB hex for platforms without OKLCH support (React Native, tvOS). Out-of-gamut clips. */
export function toHex(color: Oklch): string {
  const linear = oklabToLinearSrgb(toOklab(color));
  const rgb = linear.map(gammaEncode).map(toByteHex).join("");
  if (color.alpha === OPAQUE) {
    return `#${rgb}`;
  }
  return `#${rgb}${toByteHex(color.alpha)}`;
}

const HEX_COLOR = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i;
const HUE_TURN = 360;
// Below this chroma a colour is grey and its hue is noise; it is stored as 0.
const ACHROMATIC_CHROMA = 1e-6;

function gammaDecode(encoded: number): number {
  if (encoded <= SRGB_LINEAR_LIMIT * SRGB_LINEAR_SLOPE) {
    return encoded / SRGB_LINEAR_SLOPE;
  }
  return ((encoded + SRGB_OFFSET) / (1 + SRGB_OFFSET)) ** SRGB_GAMMA;
}

function byteAt(hex: string, index: number): number {
  return Number.parseInt(hex.slice(index, index + 2), 16) / BYTE_MAX;
}

// The inverse matrices of `oklabToLinearSrgb`, from the same reference.
function linearSrgbToOklab([red, green, blue]: LinearRgb): LinearRgb {
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  return [
    0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short,
    1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short,
    0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short,
  ];
}

/**
 * The OKLCH colour of an sRGB hex, for palettes first drawn in hex (the TV's stage). Kept at
 * full precision, so `toHex(fromHex(hex))` gives the same hex back.
 */
export function fromHex(hex: string): Oklch {
  const match = HEX_COLOR.exec(hex);
  if (match === null) {
    throw new Error(`Not a #rrggbb or #rrggbbaa colour: ${hex}`);
  }
  const rgb = match[1];
  const linear: LinearRgb = [
    gammaDecode(byteAt(rgb, 0)),
    gammaDecode(byteAt(rgb, 2)),
    gammaDecode(byteAt(rgb, 4)),
  ];
  const [lightness, a, b] = linearSrgbToOklab(linear);
  const chroma = Math.hypot(a, b);
  const hue = chroma < ACHROMATIC_CHROMA ? 0 : (Math.atan2(b, a) * 180) / Math.PI;
  const alpha = match[2] === undefined ? OPAQUE : byteAt(match[2], 0);
  return { l: lightness, c: chroma, h: (hue + HUE_TURN) % HUE_TURN, alpha };
}
