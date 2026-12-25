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
