export interface ImportSite {
  readonly specifier: string;
  readonly line: number;
}

export interface LayerCompositionSite {
  readonly call: string;
  readonly line: number;
}

type TokenKind = "code" | "string" | "comment";

interface Token {
  readonly kind: TokenKind;
  readonly end: number;
}

const QUOTES = new Set(["'", '"', "`"]);
const LINE_COMMENT = "//";
const BLOCK_COMMENT_START = "/*";
const BLOCK_COMMENT_END = "*/";

const SVELTE_SCRIPT = /<script\b[^>]*>([\s\S]*?)<\/script>/g;

// The specifier group is the second one in each pattern; the first is the opening quote.
const IMPORT_PATTERNS: ReadonlyArray<RegExp> = [
  /\bfrom\s*(["'])([^"'\n]+)\1/g,
  /\bimport\s*(["'])([^"'\n]+)\1/g,
  /\bimport\s*\(\s*(["'])([^"'\n]+)\1\s*\)/g,
  /\brequire\s*\(\s*(["'])([^"'\n]+)\1\s*\)/g,
];

const LAYER_COMPOSITION = /\bLayer\.(provideMerge|provide|mergeAll|merge)\s*\(/g;

const indexOrEnd = (text: string, search: string, from: number): number => {
  const index = text.indexOf(search, from);
  return index === -1 ? text.length : index;
};

// Plain quotes cannot span lines, so an unclosed one (say, inside a regex literal) stops there.
const endOfString = (text: string, start: number): number => {
  const quote = text[start];
  let index = start + 1;
  while (index < text.length) {
    const char = text[index];
    if (char === "\\") {
      index += 2;
      continue;
    }
    if (char === quote) {
      return index + 1;
    }
    if (char === "\n" && quote !== "`") {
      return index;
    }
    index += 1;
  }
  return text.length;
};

const readToken = (text: string, start: number): Token => {
  const pair = text.slice(start, start + 2);
  if (pair === LINE_COMMENT) {
    return { kind: "comment", end: indexOrEnd(text, "\n", start) };
  }
  if (pair === BLOCK_COMMENT_START) {
    const close = indexOrEnd(text, BLOCK_COMMENT_END, start + 2);
    return { kind: "comment", end: Math.min(close + 2, text.length) };
  }
  if (QUOTES.has(text[start] ?? "")) {
    return { kind: "string", end: endOfString(text, start) };
  }
  return { kind: "code", end: start + 1 };
};

const blankKeepingNewlines = (text: string): string => text.replace(/[^\n]/g, " ");

/** Replaces comments with spaces, keeping every newline so offsets map to the same lines. */
export const blankComments = (text: string): string => {
  const parts: Array<string> = [];
  let index = 0;
  while (index < text.length) {
    const token = readToken(text, index);
    const content = text.slice(index, token.end);
    parts.push(token.kind === "comment" ? blankKeepingNewlines(content) : content);
    index = token.end;
  }
  return parts.join("");
};

/** Keeps only the `<script>` blocks of a Svelte component, blanking the markup around them. */
export const svelteScripts = (text: string): string => {
  const kept = blankKeepingNewlines(text).split("");
  for (const match of text.matchAll(SVELTE_SCRIPT)) {
    const body = match[1] ?? "";
    const bodyStart = match.index + match[0].indexOf(body);
    kept.splice(bodyStart, body.length, ...body.split(""));
  }
  return kept.join("");
};

/** The code of a source file with comments and Svelte markup blanked out. */
export const codeOf = (path: string, text: string): string => {
  const script = path.endsWith(".svelte") ? svelteScripts(text) : text;
  return blankComments(script);
};

const lineAt = (text: string, offset: number): number => {
  const before = text.slice(0, offset);
  return before.split("\n").length;
};

export const findImports = (code: string): ReadonlyArray<ImportSite> => {
  const sites = IMPORT_PATTERNS.flatMap((pattern) =>
    Array.from(code.matchAll(pattern), (match) => ({
      specifier: match[2] ?? "",
      line: lineAt(code, match.index),
    })),
  );
  return sites.toSorted((left, right) => left.line - right.line);
};

export const findLayerComposition = (code: string): ReadonlyArray<LayerCompositionSite> =>
  Array.from(code.matchAll(LAYER_COMPOSITION), (match) => ({
    call: `Layer.${match[1] ?? ""}`,
    line: lineAt(code, match.index),
  }));
