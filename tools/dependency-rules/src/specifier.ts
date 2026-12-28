export const WORKSPACE_SCOPE = "@partyround/";

/**
 * Modules that tie code to one runtime. An entry ending in `*` matches by prefix; any other
 * entry matches the module itself and its subpaths.
 */
export const PLATFORM_MODULES: ReadonlyArray<string> = [
  "node:*",
  "cloudflare:*",
  "@cloudflare/*",
  "svelte",
  "@sveltejs/*",
  "react",
  "react-dom",
  "react-native*",
  "expo*",
  "@effect/platform-*",
  "@effect/sql-sqlite-*",
  "@effect/atom-react",
  "drizzle-orm/d1",
  "better-auth*",
  "@better-auth/*",
];

const WILDCARD = "*";

export const isRelativeSpecifier = (specifier: string): boolean =>
  specifier === "." ||
  specifier === ".." ||
  specifier.startsWith("./") ||
  specifier.startsWith("../");

export const isWorkspaceSpecifier = (specifier: string): boolean =>
  specifier.startsWith(WORKSPACE_SCOPE);

/** The package a bare specifier names: `@scope/name` or `name`, without the subpath. */
export const packageNameOf = (specifier: string): string => {
  const segments = specifier.split("/");
  const isScoped = specifier.startsWith("@");
  const nameLength = isScoped ? 2 : 1;
  return segments.slice(0, nameLength).join("/");
};

/** The subpath in `exports` notation: `@a/b` is `.`, `@a/b/c` is `./c`. */
export const subpathOf = (specifier: string): string => {
  const name = packageNameOf(specifier);
  const rest = specifier.slice(name.length);
  return rest === "" ? "." : `.${rest}`;
};

const matchesPlatformEntry = (specifier: string, entry: string): boolean => {
  if (entry.endsWith(WILDCARD)) {
    return specifier.startsWith(entry.slice(0, -WILDCARD.length));
  }
  return specifier === entry || specifier.startsWith(`${entry}/`);
};

export const isPlatformModule = (specifier: string): boolean =>
  PLATFORM_MODULES.some((entry) => matchesPlatformEntry(specifier, entry));

/** Node's subpath pattern matching: one `*` stands for any string, slashes included. */
const matchesExportKey = (subpath: string, key: string): boolean => {
  const star = key.indexOf(WILDCARD);
  if (star === -1) {
    return subpath === key;
  }
  const prefix = key.slice(0, star);
  const suffix = key.slice(star + 1);
  const isLongEnough = subpath.length >= prefix.length + suffix.length;
  return isLongEnough && subpath.startsWith(prefix) && subpath.endsWith(suffix);
};

/**
 * The subpaths a package exports, or `undefined` without an `exports` field. A string, an array
 * or a conditions object exports only the package root.
 */
export const exportedSubpaths = (exports: unknown): ReadonlyArray<string> | undefined => {
  if (exports === undefined) {
    return undefined;
  }
  if (typeof exports !== "object" || exports === null || Array.isArray(exports)) {
    return ["."];
  }
  const keys = Object.keys(exports);
  const subpathKeys = keys.filter((key) => key.startsWith("."));
  return subpathKeys.length > 0 ? subpathKeys : ["."];
};

export const isExported = (subpath: string, exportKeys: ReadonlyArray<string>): boolean =>
  exportKeys.some((key) => matchesExportKey(subpath, key));
