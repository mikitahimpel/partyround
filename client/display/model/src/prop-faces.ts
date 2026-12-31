import type { PropName } from "@partyround/game-sdk/screen";

export type { PropName };

/**
 * A flat face on a prop where text can be printed, as fractions of the trimmed image: the
 * centre, the size of the largest upright box inside the face, and the face's tilt in degrees
 * (clockwise), so text laid on it follows the prop's perspective.
 */
export interface PropFace {
  readonly centerX: number;
  readonly centerY: number;
  readonly width: number;
  readonly height: number;
  readonly rotation: number;
}

export interface PropShape {
  readonly pixelWidth: number;
  readonly pixelHeight: number;
  readonly face: PropFace | null;
}

const shape = (pixelWidth: number, pixelHeight: number, face: PropFace | null = null) => ({
  pixelWidth,
  pixelHeight,
  face,
});

// Faces measured once on the trimmed images (see scripts/build-props.sh) against a pixel grid.
export const propShapes: Readonly<Record<PropName, PropShape>> = {
  "game-room-hero": shape(970, 904),
  // The top card, inside its rounded rim; it tips down to the right.
  "question-card-stack": shape(876, 672, {
    centerX: 0.49,
    centerY: 0.34,
    width: 0.66,
    height: 0.42,
    rotation: 7,
  }),
  // The clear lower half of the cream dial, under the needle's hub, inside the gold rim.
  "timer-puck": shape(782, 674, {
    centerX: 0.5,
    centerY: 0.47,
    width: 0.46,
    height: 0.22,
    rotation: 0,
  }),
  "quiz-podium-stage-cutout": shape(988, 866),
  // The white name plate on the token's cream band, tipped up to the right.
  "player-name-token": shape(778, 624, {
    centerX: 0.6,
    centerY: 0.672,
    width: 0.42,
    height: 0.125,
    rotation: -5,
  }),
  "mystery-role-token": shape(740, 692),
  "who-am-i-stage-cutout": shape(966, 920),
  // The cream screen inside the teal frame.
  "invite-code-tile": shape(834, 598, {
    centerX: 0.446,
    centerY: 0.448,
    width: 0.66,
    height: 0.52,
    rotation: 3.5,
  }),
  "lobby-invite-stage": shape(964, 910),
  "host-pass-stage-cutout": shape(956, 802),
  "landing-how-run-round": shape(906, 854),
  "board-stage": shape(746, 896),
  "buzzer-tiles": shape(900, 774),
  "bid-paddle": shape(540, 838),
  "forehead-card": shape(756, 638),
  "phone-tv": shape(746, 684),
  "keypad-door": shape(658, 792),
  "scored-card": shape(674, 718),
};

export interface Size {
  readonly width: number;
  readonly height: number;
}

/** The largest size the prop can take inside `box` without being cropped or stretched. */
export const fitProp = (name: PropName, box: Size): Size => {
  const { pixelWidth, pixelHeight } = propShapes[name];
  const scale = Math.min(box.width / pixelWidth, box.height / pixelHeight);
  return { width: Math.round(pixelWidth * scale), height: Math.round(pixelHeight * scale) };
};

export interface FaceFrame {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly rotation: number;
}

/** Where a face sits, in points, on a prop drawn at `size`. */
export const faceFrame = (face: PropFace, size: Size): FaceFrame => {
  const width = face.width * size.width;
  const height = face.height * size.height;
  return {
    left: face.centerX * size.width - width / 2,
    top: face.centerY * size.height - height / 2,
    width,
    height,
    rotation: face.rotation,
  };
};
