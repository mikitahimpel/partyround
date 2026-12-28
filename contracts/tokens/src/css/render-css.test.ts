import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderCss } from "./render-css.ts";

const GENERATED = new URL("../../css/tokens.css", import.meta.url);

describe("renderCss", () => {
  it("matches the committed tokens.css (run `generate` after changing tokens)", () => {
    expect(readFileSync(GENERATED, "utf8")).toBe(renderCss());
  });

  it("defines both themes and the system fallback", () => {
    const css = renderCss();
    expect(css).toContain('[data-theme="dark"] {\n  color-scheme: dark;');
    expect(css).toContain('[data-theme="light"] {\n  color-scheme: light;');
    expect(css).toContain("@media (prefers-color-scheme: dark)");
  });

  it("keeps the names existing screens use", () => {
    const css = renderCss();
    for (const name of ["--space-3_5:", "--radius:", "--destructive:", "--muted-foreground:"]) {
      expect(css).toContain(name);
    }
  });
});
