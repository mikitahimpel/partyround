import { faceFrame, fitProp, propShapes, type PropName, type Size } from "./prop-faces.ts";

// System monospace faces (SF Mono, Menlo) advance a little over 0.6 em per glyph.
const MONO_ADVANCE_EM = 0.62;

/** The prop box of the showcase card that pairing and lobby screens stand their prop in. */
export const HERO_PROP_BOX: Size = { width: 720, height: 680 };

// The lobby's code column on the 1920 pt canvas: the frame less its 80 pt sides, the 820 pt
// hero card and its 48 pt gap, then the 220 pt QR code and its 40 pt gap.
export const LOBBY_CODE_WIDTH = 1920 - 80 * 2 - 820 - 48 - 220 - 40;

export interface CodeFit {
  readonly code: string;
  /** The width the code may take. */
  readonly width: number;
  /** The size the design asks for; a longer code shrinks below it. */
  readonly size: number;
  readonly tracking: number;
}

/** The largest type size, up to the design's, at which a code fits its width on one line. */
export const fitCodeSize = ({ code, width, size, tracking }: CodeFit): number => {
  const perGlyph = width / Math.max(code.length, 1) - tracking;
  return Math.min(size, Math.floor(perGlyph / MONO_ADVANCE_EM));
};

/** How wide the printable face of a prop is when it stands in the hero card. */
export const heroFaceWidth = (name: PropName): number => {
  const face = propShapes[name].face;
  if (face === null) {
    return 0;
  }
  return faceFrame(face, fitProp(name, HERO_PROP_BOX)).width;
};
