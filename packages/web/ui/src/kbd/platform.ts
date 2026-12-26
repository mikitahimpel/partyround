import { detectPlatform, type KeyboardPlatform } from "./shortcut.ts";

export function currentPlatform(): KeyboardPlatform {
  if (typeof navigator === "undefined") {
    return "apple";
  }
  return detectPlatform(navigator.platform || navigator.userAgent);
}
