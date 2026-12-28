import { stageType, type StageTypeRole } from "@partyround/display-model";

/** The CSS for one of the TV's type roles, in canvas pixels (one pixel per tvOS point). */
export const typeCss = (role: StageTypeRole): string => {
  const style = stageType[role];
  return [
    `font-size: ${style.fontSize}px`,
    `line-height: ${style.lineHeight}px`,
    `font-weight: ${style.fontWeight}`,
    `letter-spacing: ${style.letterSpacing}px`,
  ].join("; ");
};
