export type TypeRole =
  | "display"
  | "title-1"
  | "title-2"
  | "title-3"
  | "body-lg"
  | "body"
  | "callout"
  | "caption"
  | "micro";

export type TypeStyle = {
  readonly sizePx: number;
  readonly lineHeightPx: number;
  readonly weight: number;
  readonly trackingEm: number;
};

export const fontFamilies = {
  sans: [
    '"Inter Variable"',
    "Inter",
    "ui-sans-serif",
    "system-ui",
    "-apple-system",
    "BlinkMacSystemFont",
    '"Segoe UI"',
    "sans-serif",
  ],
  mono: ['"SF Mono"', "ui-monospace", '"JetBrains Mono"', "Menlo", "Consolas", "monospace"],
} as const;

export const fontWeights = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const;

// Rasmus Andersson's dynamic-metrics fit for Inter: tracking (em) = a + b * e^(c * size).
const INTER_TRACKING_A = -0.0223;
const INTER_TRACKING_B = 0.185;
const INTER_TRACKING_C = -0.1745;
const TRACKING_DECIMALS = 3;

export function interTracking(sizePx: number): number {
  const tracking = INTER_TRACKING_A + INTER_TRACKING_B * Math.exp(INTER_TRACKING_C * sizePx);
  return Number(tracking.toFixed(TRACKING_DECIMALS));
}

function style(sizePx: number, lineHeightPx: number, weight: number): TypeStyle {
  return { sizePx, lineHeightPx, weight, trackingEm: interTracking(sizePx) };
}

export const typeScale: Readonly<Record<TypeRole, TypeStyle>> = {
  display: style(40, 44, 650),
  "title-1": style(28, 34, 650),
  "title-2": style(22, 28, fontWeights.semibold),
  "title-3": style(17, 24, fontWeights.semibold),
  "body-lg": style(16, 24, fontWeights.regular),
  body: style(14, 20, fontWeights.regular),
  callout: style(13, 18, fontWeights.regular),
  caption: style(12, 16, fontWeights.medium),
  micro: style(11, 14, fontWeights.medium),
};
