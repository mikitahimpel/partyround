// tvOS HIG: nothing on a TV is legible below 23 pt.
export const TV_MIN_FONT_SIZE = 23;
// Read from a sofa about 3 m from a 55" set: what a screen is saying is at least this big…
export const TV_PRIMARY_MIN_SIZE = 36;
// …and what goes with it (a note, a label, an eyebrow) at least this big.
export const TV_SECONDARY_MIN_SIZE = 28;

type Weight = "400" | "500" | "600" | "700" | "800" | "900";

export type StageTypeStyle = {
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly fontWeight: Weight;
  readonly letterSpacing: number;
};

// Big headings set tight, like the website's display type.
const HEADING_TRACKING_EM = -0.03;
// Small caps labels open up so they stay legible at 3 m.
const EYEBROW_TRACKING_EM = 0.12;

const style = (
  fontSize: number,
  fontWeight: Weight,
  lineHeightRatio: number,
  trackingEm = 0,
): StageTypeStyle => ({
  fontSize,
  fontWeight,
  lineHeight: Math.round(fontSize * lineHeightRatio),
  letterSpacing: Number((fontSize * trackingEm).toFixed(2)),
});

/** Point sizes from the approved mockups, drawn on the 1920×1080 pt tvOS canvas. */
export const stageType = {
  hero: style(104, "800", 1.02, HEADING_TRACKING_EM),
  headline: style(84, "800", 1.04, HEADING_TRACKING_EM),
  title: style(60, "800", 1.1, HEADING_TRACKING_EM / 2),
  label: style(40, "800", 1.2),
  chip: style(TV_PRIMARY_MIN_SIZE, "700", 1.2),
  lead: style(TV_PRIMARY_MIN_SIZE, "500", 1.3),
  brand: style(30, "700", 1.2),
  body: style(TV_SECONDARY_MIN_SIZE, "500", 1.35),
  caption: style(TV_SECONDARY_MIN_SIZE, "500", 1.35),
  eyebrow: style(TV_SECONDARY_MIN_SIZE, "600", 1.3, EYEBROW_TRACKING_EM),
} as const;

export type StageTypeRole = keyof typeof stageType;

// tvOS maps this generic family to SF Mono, which keeps code glyphs (0/O, 1/I) apart.
export const MONO_FONT_FAMILY = "ui-monospace";
