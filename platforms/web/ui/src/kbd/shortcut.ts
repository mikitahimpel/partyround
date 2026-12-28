export type ShortcutKey =
  | "mod"
  | "shift"
  | "alt"
  | "ctrl"
  | "enter"
  | "escape"
  | "up"
  | "down"
  | "left"
  | "right"
  | "backspace"
  | "tab"
  | (string & {});

export type KeyboardPlatform = "apple" | "other";

const APPLE_GLYPHS: Readonly<Record<string, string>> = {
  mod: "⌘",
  shift: "⇧",
  alt: "⌥",
  ctrl: "⌃",
};

const OTHER_GLYPHS: Readonly<Record<string, string>> = {
  mod: "Ctrl",
  shift: "Shift",
  alt: "Alt",
  ctrl: "Ctrl",
};

const SHARED_GLYPHS: Readonly<Record<string, string>> = {
  enter: "↵",
  escape: "Esc",
  up: "↑",
  down: "↓",
  left: "←",
  right: "→",
  backspace: "⌫",
  tab: "⇥",
};

const APPLE_PLATFORM_PATTERN = /mac|iphone|ipad|ipod/i;

export function detectPlatform(platformName: string): KeyboardPlatform {
  return APPLE_PLATFORM_PATTERN.test(platformName) ? "apple" : "other";
}

export function keyLabel(key: ShortcutKey, platform: KeyboardPlatform): string {
  const modifiers = platform === "apple" ? APPLE_GLYPHS : OTHER_GLYPHS;
  return modifiers[key] ?? SHARED_GLYPHS[key] ?? key.toUpperCase();
}

export function shortcutLabels(
  keys: ReadonlyArray<ShortcutKey>,
  platform: KeyboardPlatform,
): ReadonlyArray<string> {
  return keys.map((key) => keyLabel(key, platform));
}

/** Whether a keyboard event is `mod` (⌘ on Apple, Ctrl elsewhere) plus `key`. */
export function isModShortcut(event: KeyboardEvent, key: string, platform: KeyboardPlatform) {
  const modPressed = platform === "apple" ? event.metaKey : event.ctrlKey;
  return modPressed && event.key.toLowerCase() === key.toLowerCase();
}
