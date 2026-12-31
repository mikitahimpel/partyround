import { describe, expect, it } from "vitest";
import { compareWithBaseline, countViolations } from "./baseline.ts";
import { isHardcodedCopy, lintProject } from "./lint.ts";
import { checkDeclaration, isForbiddenUtility } from "./rules.ts";
import { readSvelteFile } from "./svelte-file.ts";

const APP = "platforms/web/app/src/lib";
const UI = "platforms/web/ui/src";
// Built from parts so the dependency lint doesn't read the fixture as this package's import.
const UI_SECTION = ["@partyround", "ui", "section"].join("/");
const IMPORT_SECTION = `<script>import { Section } from "${UI_SECTION}";</script>`;

const lint = (files: Record<string, string>) => {
  const sources = new Map(Object.entries(files));
  const project = new Map(
    [...sources]
      .filter(([path]) => path.endsWith(".svelte"))
      .map(([path, text]) => [path, readSvelteFile(text)] as const),
  );
  return lintProject(project, sources, sources);
};

const rulesOf = (property: string, value: string, isApp = true) =>
  checkDeclaration(property, value, { isApp }).map((found) => found.rule);

describe("declarations", () => {
  it("take spacing, heights, radii and shadows from tokens", () => {
    expect(rulesOf("padding", "12px var(--space-2)")).toEqual(["raw-spacing"]);
    expect(rulesOf("padding", "var(--card-padding)")).toEqual([]);
    expect(rulesOf("margin-inline", "auto")).toEqual([]);
    expect(rulesOf("gap", "calc(var(--space-2) * 2)")).toEqual([]);
    expect(rulesOf("min-height", "2.75rem")).toEqual(["raw-size"]);
    expect(rulesOf("height", "100dvh")).toEqual([]);
    expect(rulesOf("border-radius", "12px")).toEqual(["raw-radius"]);
    expect(rulesOf("border-radius", "var(--radius-md)")).toEqual(["primitive-radius"]);
    expect(rulesOf("box-shadow", "0 1px 2px var(--color-shadow)")).toEqual(["raw-shadow"]);
    expect(rulesOf("box-shadow", "var(--card-elevation)")).toEqual([]);
  });

  it("let columns and widths shrink with the page", () => {
    expect(rulesOf("grid-template-columns", "minmax(0, 1fr)")).toEqual([]);
    expect(rulesOf("grid-template-columns", "repeat(2, minmax(0, 1fr))")).toEqual([]);
    expect(rulesOf("grid-template-columns", "1fr auto")).toEqual(["content-sized-track"]);
    expect(rulesOf("grid-template-columns", "minmax(0, 1fr) max-content")).toEqual([
      "content-sized-track",
    ]);
    expect(rulesOf("grid-template-columns", "12rem minmax(0, 1fr)")).toEqual([
      "content-sized-track",
    ]);
    expect(rulesOf("grid-template", "auto / minmax(0, 1fr)")).toEqual([]);
    expect(rulesOf("width", "320px")).toEqual(["fixed-width"]);
    expect(rulesOf("min-width", "0")).toEqual([]);
    expect(rulesOf("width", "100%")).toEqual([]);
    expect(rulesOf("width", "min(100% - 2rem, 32rem)")).toEqual([]);
    expect(
      rulesOf("grid-template-columns", "repeat(auto-fit, minmax(min(100%, 12rem), 1fr))"),
    ).toEqual([]);
    expect(rulesOf("max-width", "40rem")).toEqual([]);
    expect(rulesOf("width", "320px", false)).toEqual([]);
  });

  it("keep colours to tokens, also in token fallbacks", () => {
    expect(rulesOf("color", "#fff")).toEqual(["raw-colour"]);
    expect(rulesOf("background", "rgb(0 0 0 / 10%)")).toEqual(["raw-colour"]);
    expect(rulesOf("color", "white")).toEqual(["raw-colour"]);
    expect(rulesOf("color", "var(--color-foreground)")).toEqual([]);
    expect(rulesOf("--white-ish", "var(--color-face)")).toEqual([]);
  });

  it("leave borders, dividers and focus rings to the design system", () => {
    expect(rulesOf("border", "1px solid var(--color-border)")).toEqual(["border"]);
    expect(rulesOf("border-bottom-color", "var(--color-border)")).toEqual(["border"]);
    expect(rulesOf("border", "none")).toEqual([]);
    expect(rulesOf("outline", "none")).toEqual(["focus-ring"]);
    expect(rulesOf("border", "1px solid var(--color-border)", false)).toEqual([]);
  });
});

describe("utility classes", () => {
  it("flag size, colour, edge and shadow utilities", () => {
    for (const name of ["p-4", "md:px-2", "rounded-lg", "h-10", "size-4", "border", "shadow-md"]) {
      expect(isForbiddenUtility(name), name).toBe(true);
    }
    expect(isForbiddenUtility("bg-red-500")).toBe(true);
    expect(isForbiddenUtility("text-[#333]")).toBe(true);
    expect(isForbiddenUtility("p-[13px]")).toBe(true);
  });

  it("leave tokens, keywords and non-utility classes alone", () => {
    for (const name of ["p-(--card-padding)", "h-full", "mx-auto", "bg-primary", "text-sm"]) {
      expect(isForbiddenUtility(name), name).toBe(false);
    }
    for (const name of ["page-header", "hero", "border-glow", "to-do"]) {
      expect(isForbiddenUtility(name), name).toBe(false);
    }
  });

  it("skip class names the file styles itself", () => {
    const found = lint({
      [`${APP}/a.svelte`]: `<div class="h-1 p-4"></div><style>.h-1 { color: inherit; }</style>`,
    });
    expect(found.map((v) => v.detail)).toEqual(["p-4"]);
  });
});

describe("surfaces", () => {
  const section = `<section data-slot="section"><slot /></section>`;
  const sectionIndex = `export { default as Section } from "./section.svelte";`;
  const designSystem = {
    [`${UI}/section/section.svelte`]: section,
    [`${UI}/section/index.ts`]: sectionIndex,
  };

  it("flag a Section inside a Section", () => {
    const found = lint({
      ...designSystem,
      [`${APP}/page.svelte`]: `${IMPORT_SECTION}
<Section title="a">
  <Section title="b">x</Section>
</Section>`,
    });
    expect(found).toEqual([expect.objectContaining({ rule: "surface-in-surface", line: 3 })]);
  });

  it("leave a plain Section, which draws no surface, alone", () => {
    const found = lint({
      ...designSystem,
      [`${APP}/page.svelte`]: `${IMPORT_SECTION}
<Section><Section variant="plain">x</Section></Section>`,
    });
    expect(found).toEqual([]);
  });

  it("follow app components whose markup starts with a surface", () => {
    const found = lint({
      ...designSystem,
      [`${APP}/cards/pack-card.svelte`]: `${IMPORT_SECTION}
{#if true}<Section>{m.title()}</Section>{/if}`,
      [`${APP}/cards/index.ts`]: `export { default as PackCard } from "./pack-card.svelte";`,
      [`${APP}/lifted.svelte`]: `<div class="tile"><slot /></div>
<style>.tile { box-shadow: var(--card-elevation); }</style>`,
      [`${APP}/page.svelte`]: `<script>
  import { PackCard } from "$lib/cards";
  import Lifted from "./lifted.svelte";
</script>
<Lifted><PackCard /></Lifted>`,
    });
    expect(found.map((v) => `${v.path}:${v.line} ${v.detail}`)).toEqual([
      `${APP}/page.svelte:5 <PackCard> inside another surface`,
    ]);
  });
});

describe("baseline", () => {
  const violations = lint({
    [`${APP}/a.svelte`]: `<style>.a { padding: 3px; margin: 2px; }</style>`,
  });

  it("fails only when a file breaks a rule more often than its count", () => {
    const baseline = countViolations(violations);
    expect(compareWithBaseline(violations, baseline)).toEqual({ over: [], fixed: [] });
    const fewer = { [`${APP}/a.svelte`]: { "raw-spacing": 1 } };
    expect(compareWithBaseline(violations, fewer).over).toHaveLength(2);
  });

  it("asks for a rewrite once a file has fewer than its count", () => {
    const more = { [`${APP}/a.svelte`]: { "raw-spacing": 3 } };
    expect(compareWithBaseline(violations, more).fixed).toEqual([
      `${APP}/a.svelte raw-spacing: 3 → 2`,
    ]);
  });
});

describe("copy and dialogs", () => {
  it("tells a hand-written word from a brand, a code or a symbol", () => {
    expect(isHardcodedCopy("LIVE NOW")).toBe(true);
    expect(isHardcodedCopy("Sample room")).toBe(true);
    expect(isHardcodedCopy("PartyRound")).toBe(false);
    expect(isHardcodedCopy("Claude Code")).toBe(false);
    expect(isHardcodedCopy("ABC234")).toBe(false);
    expect(isHardcodedCopy(" · ")).toBe(false);
    expect(isHardcodedCopy("&nbsp;")).toBe(false);
  });

  it("flags markup copy and native dialogs in the app, not copy in dev pages", () => {
    const page = [
      "<script>function drop() { if (window.confirm('Sure?')) go(); }</script>",
      '<Hero kicker="LIVE NOW" title={m.title()} /><p>{m.body()}</p><code>npm i</code>',
    ].join("\n");
    const rules = (path: string) => lint({ [path]: page }).map((violation) => violation.rule);
    expect(rules(`${APP}/page.svelte`).sort()).toEqual(["hardcoded-copy", "native-dialog"]);
    expect(rules("platforms/web/app/src/routes/dev/page.svelte")).toEqual(["native-dialog"]);
  });
});
