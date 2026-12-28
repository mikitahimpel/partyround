export { default as Kbd } from "./kbd.svelte";
export { currentPlatform } from "./platform.ts";
export {
  detectPlatform,
  isModShortcut,
  keyLabel,
  shortcutLabels,
  type KeyboardPlatform,
  type ShortcutKey,
} from "./shortcut.ts";
