import { type MaterialName, type NativeShadow, nativeTokens } from "@partyround/tokens";

const shadowCss = (shadow: NativeShadow): string =>
  [
    shadow.inset ? "inset" : "",
    `${shadow.offsetX}px`,
    `${shadow.offsetY}px`,
    `${shadow.blurRadius}px`,
    `${shadow.spreadDistance}px`,
    shadow.color,
  ]
    .filter((part) => part !== "")
    .join(" ");

/**
 * The big screen's material as a CSS `box-shadow`: light along the top edge and a soft shadow
 * under it. It reads the TV's values (`nativeTokens`), so the browser display and the Apple TV
 * draw the same pieces the same way, whatever theme the rest of the site is in.
 */
export const materialCss = (name: MaterialName): string =>
  nativeTokens.elevation[name].map(shadowCss).join(", ");
