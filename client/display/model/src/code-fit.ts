import { faceFrame, fitProp, propShapes, type PropName, type Size } from "./prop-faces.ts";
import { tvSafeArea } from "./theme/layout.ts";

// System monospace faces (SF Mono, Menlo) advance a little over 0.6 em per glyph.
const MONO_ADVANCE_EM = 0.62;

/** The prop box of the showcase card that pairing and lobby screens stand their prop in. */
export const HERO_PROP_BOX: Size = { width: 720, height: 680 };

/**
 * How big a QR code stands on a 1920x1080 pt TV screen, quiet zone included: large enough for a
 * phone to read from a sofa about 3 m from a 55-65" set.
 */
export const TV_QR_SIZE = 380;

// The lobby's code column on the 1920 pt canvas: the frame less its safe-area sides, the 820 pt
// hero card and its 48 pt gap, then the QR code and its 40 pt gap.
export const LOBBY_CODE_WIDTH = 1920 - tvSafeArea.horizontal * 2 - 820 - 48 - TV_QR_SIZE - 40;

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

/** A prop's face, in points, when the prop is drawn to fit `box`; null for a prop without one. */
export const faceSizeIn = (name: PropName, box: Size): Size | null => {
  const face = propShapes[name].face;
  if (face === null) {
    return null;
  }
  const frame = faceFrame(face, fitProp(name, box));
  return { width: frame.width, height: frame.height };
};

// A face is measured to the edge of its board; the board's rounded corners and the prop's
// perspective take the outer tenth of its width and fifth of its height, so a code stays inside
// this inset on every side.
const FACE_INSET_X = 0.1;
const FACE_INSET_Y = 0.2;

/** The part of a face a code may cover: the face less an even inset on each side. */
export const faceTextBox = (face: Size): Size => ({
  width: face.width * (1 - FACE_INSET_X * 2),
  height: face.height * (1 - FACE_INSET_Y * 2),
});

export interface CodeOnFace {
  readonly code: string;
  /** The face's size at the size the prop is drawn (`faceSizeIn`). */
  readonly face: Size;
  /** The size the design asks for; a longer code, or a smaller prop, shrinks below it. */
  readonly size: number;
  readonly tracking: number;
}

/**
 * The largest type size, up to the design's, at which a code sits inside a prop's face with even
 * room around it. The width keeps one more `tracking` free: tracking also follows the last glyph,
 * and the renderer puts the same space before the first to keep the code centred.
 */
export const fitCodeOnFace = ({ code, face, size, tracking }: CodeOnFace): number => {
  const box = faceTextBox(face);
  const byWidth = fitCodeSize({ code, width: box.width - tracking, size, tracking });
  // The code is one line whose height is its type size.
  const byHeight = Math.floor(box.height);
  return Math.min(byWidth, byHeight);
};

/** The width a code takes at `size`, the balancing space before it included. */
export const codeWidth = (code: string, size: number, tracking: number): number =>
  code.length * (size * MONO_ADVANCE_EM + tracking) + tracking;
