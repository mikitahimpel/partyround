/**
 * The style rules. Each one keeps a class of crooked UI out of pages: a size, colour or edge
 * written by hand drifts from its neighbours, so pages take them from tokens and leave borders,
 * dividers and focus rings to the design system.
 */
export const RULES = {
  "raw-spacing": "padding, margin and gap come from a space token (--card-padding, --space-*)",
  "raw-size": "a height comes from a token (--control-height-*, --row-height)",
  "raw-radius": "a radius comes from a radius token (--control-radius, --card-radius)",
  "primitive-radius": "the app names a radius by its job (--card-radius), not its size",
  "raw-colour": "a colour comes from a colour token (--color-*)",
  "raw-shadow": "a shadow comes from an elevation token (--card-elevation, --face-elevation)",
  border: "no border or divider outside the design system; depth comes from elevation",
  "focus-ring": "the focus ring belongs to the design system; set --focus-ring-offset instead",
  "surface-in-surface": "a surface sits on the page, never inside another surface",
  "utility-class": "no Tailwind size, colour, edge or shadow utility; use a component or token",
  "content-sized-track":
    "a grid column shrinks with the page: minmax(0, 1fr), not auto, *-content, a bare fr or a length",
  "fixed-width": "a width comes from the page frame, not a length; cap it with max-width instead",
  "hardcoded-copy": "words a person reads come from messages (m.*), so every locale has them",
  "native-dialog": "no window.confirm, alert or prompt: use the design system's dialog",
} as const;

export type RuleId = keyof typeof RULES;

export interface Finding {
  readonly rule: RuleId;
  readonly line: number;
  readonly detail: string;
}

/** A regular expression from parts, so a long pattern reads one piece per line. */
const pattern = (parts: ReadonlyArray<string>, flags = ""): RegExp =>
  new RegExp(parts.join(""), flags);

const SIDE = "(?:-(?:top|right|bottom|left|block|inline))?(?:-(?:start|end))?";
const SPACING_PROPERTY = pattern(["^(?:padding|margin|gap|row-gap|column-gap)", SIDE, "$"]);
const SIZE_PROPERTY = /^(?:min-|max-)?(?:height|block-size)$/;
const RADIUS_PROPERTY = /^border(?:-[a-z]+)*-radius$/;
const SHADOW_PROPERTY = /^(?:box-shadow|text-shadow)$/;
const BORDER_PROPERTY = pattern(["^(?:border", SIDE, "(?:-(?:width|style|color))?|column-rule)$"]);
const FOCUS_RING_PROPERTY = /^outline(?:-(?:width|style|color|offset))?$/;
const TRACK_PROPERTY = /^grid-(?:template-columns|auto-columns|template)$/;
// A width the content can't shrink below; max-width only caps, so it stays allowed.
const WIDTH_PROPERTY = /^(?:width|min-width|inline-size|min-inline-size|flex-basis)$/;

// px, rem, em and ch are hand-picked sizes. Viewport units and percentages describe layout, not a
// design size, so they stay allowed.
const RAW_LENGTH = /(?<![\w-])-?\d*\.?\d+(?:px|rem|em|ch)\b/;
const RAW_COLOUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/;
const NAMED_COLOUR = pattern([
  "(?<![\\w-])",
  "(?:white|black|red|green|blue|yellow|orange|purple|pink|gray|grey|silver|gold)",
  "(?![\\w-])",
]);
const PRIMITIVE_RADIUS = /var\(--radius-[a-z0-9]+\)/;
const DROP_SHADOW = /drop-shadow\(/;
const NO_EDGE = /^(?:none|0|0 none|none 0|initial|unset)$/;
// A track sized by its content: it grows to the longest word and pushes the page wider.
const CONTENT_TRACK = /(?<![\w-])(?:auto|max-content|min-content|fit-content)(?![\w-])/;
// `1fr` is `minmax(auto, 1fr)`: never narrower than its content. `minmax(0, 1fr)` shrinks.
const BARE_FR = /(?<![\w.])\d*\.?\d+fr\b/;

/** The value with every `var(--token)` and `var(--token, fallback)` reduced to a placeholder. */
const withoutTokens = (value: string): string => {
  let previous = "";
  let current = value;
  // Nested fallbacks (`var(--a, var(--b))`) collapse from the inside out.
  while (current !== previous) {
    previous = current;
    current = current.replace(/var\(--[\w-]+(?:\s*,[^()]*)?\)/g, "TOKEN");
  }
  return current;
};

const hasRawLength = (value: string): boolean => RAW_LENGTH.test(withoutTokens(value));

/**
 * The value with tokens reduced and every `min(…)` holding a percentage replaced: `min(100%,
 * 32rem)` is never wider than its container, so the length in it only caps.
 */
const withoutShrinking = (value: string): string =>
  withoutTokens(value).replace(/min\([^()]*%[^()]*\)/g, "SHRINKS");

/** The columns of a grid value: `grid-template` keeps them after the slash. */
const columnsOf = (property: string, value: string): string =>
  property === "grid-template" ? (value.split("/")[1] ?? "") : value;

/** Whether a column track list has a track sized by its content or by hand. */
const hasContentSizedTrack = (columns: string): boolean => {
  // `minmax(0, …)` is the shrinking form; repeat counts and auto-fill are not track sizes.
  const tracks = withoutShrinking(columns)
    .replace(/minmax\(\s*(?:0(?:px)?|SHRINKS)\s*,[^)]*\)/g, "SHRINKS")
    .replace(/repeat\(\s*(?:\d+|auto-fill|auto-fit)\s*,/g, "repeat(");
  return CONTENT_TRACK.test(tracks) || RAW_LENGTH.test(tracks) || BARE_FR.test(tracks);
};

const hasRawColour = (value: string): boolean => {
  const bare = withoutTokens(value);
  return RAW_COLOUR.test(bare) || NAMED_COLOUR.test(bare);
};

export interface DeclarationScope {
  /** Pages and app components; false inside the design-system package. */
  readonly isApp: boolean;
}

/** The rules one CSS declaration breaks. */
export const checkDeclaration = (
  property: string,
  rawValue: string,
  scope: DeclarationScope,
): ReadonlyArray<{ readonly rule: RuleId; readonly detail: string }> => {
  const name = property.trim().toLowerCase();
  const value = rawValue.trim();
  const detail = `${name}: ${value}`;
  const found: Array<{ rule: RuleId; detail: string }> = [];
  const isCustomProperty = name.startsWith("--");

  if (hasRawColour(value)) {
    found.push({ rule: "raw-colour", detail });
  }
  if (RADIUS_PROPERTY.test(name) && hasRawLength(value)) {
    found.push({ rule: "raw-radius", detail });
  }
  if (!scope.isApp || isCustomProperty) {
    return found;
  }
  if (RADIUS_PROPERTY.test(name) && PRIMITIVE_RADIUS.test(value)) {
    found.push({ rule: "primitive-radius", detail });
  }
  if (SPACING_PROPERTY.test(name) && hasRawLength(value)) {
    found.push({ rule: "raw-spacing", detail });
  }
  if (SIZE_PROPERTY.test(name) && hasRawLength(value)) {
    found.push({ rule: "raw-size", detail });
  }
  const isShadow = SHADOW_PROPERTY.test(name) || (name === "filter" && DROP_SHADOW.test(value));
  if (isShadow && hasRawLength(value)) {
    found.push({ rule: "raw-shadow", detail });
  }
  if (BORDER_PROPERTY.test(name) && !NO_EDGE.test(value)) {
    found.push({ rule: "border", detail });
  }
  if (FOCUS_RING_PROPERTY.test(name)) {
    found.push({ rule: "focus-ring", detail });
  }
  if (TRACK_PROPERTY.test(name) && hasContentSizedTrack(columnsOf(name, value))) {
    found.push({ rule: "content-sized-track", detail });
  }
  if (WIDTH_PROPERTY.test(name) && RAW_LENGTH.test(withoutShrinking(value))) {
    found.push({ rule: "fixed-width", detail });
  }
  return found;
};

// Utilities that set a size, colour, edge or shadow. Typography, layout and display utilities
// (`text-sm`, `flex`, `grid-cols-2`) are left alone.
const UTILITY = pattern([
  "^-?(?:",
  "p[xytrblse]?|m[xytrblse]?|gap(?:-[xy])?|space-[xy]",
  "|rounded(?:-[a-z]+)?|h|min-h|max-h|size",
  "|bg|shadow|border(?:-[xytrblse])?|divide(?:-[xy])?|ring(?:-offset)?|outline",
  "|fill|stroke|from|via|to",
  ")(?:-(.+))?$",
]);
const TEXT_COLOUR = /^text-(?:[a-z]+-\d{2,3}|\[#|white$|black$)/;
// Values that say "none" or "fill the box", not a size or colour picked by hand.
const KEYWORD_VALUE =
  /^(?:0|auto|full|screen|dvh|svh|lvh|fit|min|max|none|transparent|current|inherit|px)$/;
const TOKEN_VALUE = /^(?:\(--[\w-]+\)|\[var\(--[\w-]+\)\])$/;
// What Tailwind puts after the dash: a step, a fraction, an arbitrary value, a palette shade or a
// size name. A named theme colour (`bg-primary`) reads a token and doesn't match.
const UTILITY_VALUE = pattern([
  "^(?:[xytrblse]-)?(?:",
  "\\d+(?:\\.\\d+)?|\\d+\\/\\d+|\\[.+\\]|\\(.+\\)|[a-z]+-\\d{2,3}(?:\\/\\d+)?",
  "|2?xs|sm|md|lg|\\d?xl|inner|white|black",
  "|0|auto|full|screen|dvh|svh|lvh|fit|min|max|none|transparent|current|inherit|px",
  ")$",
]);

/** Whether one class name is a size, colour, edge or shadow utility written by hand. */
export const isForbiddenUtility = (className: string): boolean => {
  const base = className.split(":").at(-1) ?? className;
  const name = base.replace(/^!/, "");
  if (TEXT_COLOUR.test(name)) {
    return true;
  }
  const match = UTILITY.exec(name);
  if (match === null) {
    return false;
  }
  const value = match[1];
  // A bare `border`, `rounded` or `shadow` draws an edge of the default size.
  if (value === undefined) {
    return /^(?:rounded|shadow|border|ring|outline|divide)/.test(name);
  }
  const side = value.replace(/^[xytrblse]-/, "");
  if (!UTILITY_VALUE.test(value) || KEYWORD_VALUE.test(side)) {
    return false;
  }
  return !TOKEN_VALUE.test(side);
};
