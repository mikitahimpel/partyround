export * from "./board.ts";
export * from "./clock.ts";
export * from "./code-fit.ts";
export * from "./choice-fit.ts";
export * from "./standings-board.ts";
// Every big screen plays its demo at the SDK's table, with the SDK's sample pictures.
export {
  demoPictureIds,
  demoPlayerIds,
  demoSeats,
  type DemoPictureName,
} from "@partyround/game-sdk/screen";
export {
  brandMarkSvg,
  gameMarkSvg,
  type MarkName,
  markNames,
  markSvg,
  stageMarkSize,
} from "./marks/marks.ts";
export * from "./pictures.ts";
export { signedPoints, totalPoints } from "@partyround/game-sdk/screen";
export * from "./podium.ts";
export * from "./prop-faces.ts";
export * from "./qr-runs.ts";
export * from "./seats.ts";
export * from "./token-layout.ts";
export { playerColor, seatColor, seatColors, tvColors } from "./theme/colors.ts";
export { tvSafeArea } from "./theme/layout.ts";
export {
  answerColor,
  answerColors,
  answerInk,
  resultNoteColor,
  stageColors,
} from "./theme/stage.ts";
export {
  MONO_FONT_FAMILY,
  stageType,
  type StageTypeRole,
  type StageTypeStyle,
  TV_MIN_FONT_SIZE,
} from "./theme/stage-type.ts";
