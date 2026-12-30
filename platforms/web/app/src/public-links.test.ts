import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Public pages carry their language in the address (/ru/login), so a link to one goes through
// `localeHref` or a reader on a Russian page lands on the English one. App and room addresses
// (/app, /join, /display, /tv) read the language from the cookie and stay plain.

// import.meta.url is a Vite `/@fs/` URL under jsdom; the dirname is a real path.
const SOURCE_ROOT = import.meta.dirname;

/** Directories whose links never reach a public page in the reader's language. */
const SKIPPED = ["routes/dev", "lib/modules/design-catalog", "lib/paraglide"];

// href="/login", href={"/signup"}, href={`/privacy`}: a literal path that is not an app address.
const PLAIN_PUBLIC_HREF = /href=(?:"|\{["`])\/(?!app\/|join\/|display|tv\b|api\/)[^"`]*["`]/g;

const svelteFiles = (dir: string): ReadonlyArray<string> =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (SKIPPED.some((skipped) => relative(SOURCE_ROOT, path).startsWith(skipped))) return [];
    if (entry.isDirectory()) return svelteFiles(path);
    return entry.name.endsWith(".svelte") ? [path] : [];
  });

describe("links to public pages", () => {
  it("go through localeHref", () => {
    const plain = svelteFiles(SOURCE_ROOT).flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(PLAIN_PUBLIC_HREF)].map(
        (match) => `${relative(SOURCE_ROOT, file)}: ${match[0]}`,
      ),
    );
    expect(plain).toEqual([]);
  });
});
