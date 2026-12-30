import { posix } from "node:path";
import type { ImportedName } from "./svelte-file.ts";

/** Where the web packages live, relative to the repository root. */
export const APP_SOURCE = "platforms/web/app/src";
export const UI_SOURCE = "platforms/web/ui/src";

const UI_PACKAGE = "@partyround/ui/";
const LIB_ALIAS = "$lib/";
// Re-exports are followed this deep; module indexes in the app nest two or three levels.
const MAX_REEXPORT_DEPTH = 6;

/** The text of a module file (`index.ts`) by repository path, if it exists. */
export type ModuleTexts = ReadonlyMap<string, string>;

const moduleFileOf = (path: string, texts: ModuleTexts): string | undefined => {
  if (path.endsWith(".svelte")) {
    return path;
  }
  const candidates = [`${path}/index.ts`, `${path}.ts`, path];
  return candidates.find((candidate) => texts.has(candidate));
};

const pathOfSource = (source: string, fromFile: string): string | undefined => {
  if (source.startsWith(UI_PACKAGE)) {
    return `${UI_SOURCE}/${source.slice(UI_PACKAGE.length)}`;
  }
  if (source.startsWith(LIB_ALIAS)) {
    return `${APP_SOURCE}/lib/${source.slice(LIB_ALIAS.length)}`;
  }
  if (source.startsWith(".")) {
    return posix.join(posix.dirname(fromFile), source);
  }
  return undefined;
};

// `export { … ` up to a name, and from the name to ` … } from "source"`.
const EXPORT_LIST_START = "export\\s*\\{[^}]*?";
const EXPORT_LIST_END = "[^}]*\\}\\s*from\\s*[\"']([^\"']+)[\"']";

const escape = (name: string): string => name.replace(/[$]/g, "\\$");

/** The Svelte file a module exports under `name`, following re-exports. */
const resolveExport = (
  moduleFile: string,
  name: string,
  texts: ModuleTexts,
  depth: number,
): string | undefined => {
  if (moduleFile.endsWith(".svelte")) {
    return name === "default" ? moduleFile : undefined;
  }
  const text = texts.get(moduleFile);
  if (text === undefined || depth > MAX_REEXPORT_DEPTH) {
    return undefined;
  }
  const follow = (source: string, exported: string) => {
    const target = pathOfSource(source, moduleFile);
    const file = target === undefined ? undefined : moduleFileOf(target, texts);
    return file === undefined ? undefined : resolveExport(file, exported, texts, depth + 1);
  };
  const reexport = new RegExp(
    `${EXPORT_LIST_START}\\b([\\w$]+)\\s+as\\s+${escape(name)}\\b${EXPORT_LIST_END}`,
  ).exec(text);
  if (reexport !== null) {
    return follow(reexport[2]!, reexport[1]!);
  }
  const sameName = new RegExp(
    `${EXPORT_LIST_START}(?<![\\w$]\\s+as\\s+)\\b${escape(name)}\\b(?!\\s+as)${EXPORT_LIST_END}`,
  ).exec(text);
  if (sameName !== null) {
    return follow(sameName[1]!, name);
  }
  // `import Root from "./card.svelte"; export { Root as Card }`.
  const localAlias = new RegExp(`export\\s*\\{[^}]*?\\b([\\w$]+)\\s+as\\s+${escape(name)}\\b`).exec(
    text,
  );
  const local = localAlias?.[1] ?? name;
  const imported = new RegExp(`import\\s+${escape(local)}\\b[^;]*?from\\s*["']([^"']+)["']`).exec(
    text,
  );
  if (imported !== null) {
    return follow(imported[1]!, "default");
  }
  for (const star of text.matchAll(/export\s*\*\s*from\s*["']([^"']+)["']/g)) {
    const found = follow(star[1]!, name);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
};

/**
 * The Svelte file behind a tag such as `Section` or `Card.Root`, through the file's imports,
 * or `undefined` for a package outside the web app and the design system.
 */
export const resolveComponent = (
  tag: string,
  fromFile: string,
  imports: ReadonlyArray<ImportedName>,
  texts: ModuleTexts,
): string | undefined => {
  const [head, member] = tag.split(".");
  const imported = imports.find((name) => name.local === head);
  if (imported === undefined) {
    return undefined;
  }
  const target = pathOfSource(imported.source, fromFile);
  const file = target === undefined ? undefined : moduleFileOf(target, texts);
  if (file === undefined) {
    return undefined;
  }
  const exported = imported.imported === "*" ? member : imported.imported;
  return exported === undefined ? undefined : resolveExport(file, exported, texts, 0);
};
