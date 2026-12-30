import { describe, expect, it } from "vitest";
import { affectedFilters } from "./affected.ts";
import { compareWithBaseline, formatBaseline, signatureOf, type Finding } from "./report.ts";

const finding = (route: string, element: string, width = 390): Finding => ({
  route,
  rule: "text-inset",
  element,
  detail: "text 4px from a 16px curve",
  locale: "en",
  width,
  theme: "light",
  box: { x: 0, y: 0, width: 10, height: 10 },
});

describe("baseline", () => {
  it("knows a problem by page, rule and element, wherever it shows", () => {
    const findings = [finding("landing", "div.chip", 360), finding("landing", "div.chip", 1440)];
    expect(JSON.parse(formatBaseline(findings))).toEqual(["landing | text-inset | div.chip"]);
  });

  it("fails on a new problem and lists known ones that are gone on audited pages only", () => {
    const baseline = [
      signatureOf(finding("landing", "div.chip")),
      signatureOf(finding("landing", "div.gone")),
      signatureOf(finding("login", "div.other")),
    ];
    const found = [finding("landing", "div.chip"), finding("landing", "div.new")];
    const outcome = compareWithBaseline(found, baseline, new Set(["landing"]));
    expect(outcome.failures.map((f) => f.element)).toEqual(["div.new"]);
    expect(outcome.gone).toEqual(["landing | text-inset | div.gone"]);
  });
});

describe("affected routes", () => {
  it("audits everything when the design system or tokens change", () => {
    expect(affectedFilters(["platforms/web/ui/src/button/button.svelte"])).toBeNull();
    expect(affectedFilters(["contracts/tokens/src/spacing.ts"])).toBeNull();
  });

  it("narrows to the pages a module or route shows on", () => {
    expect(
      affectedFilters(["platforms/web/app/src/lib/modules/game/board/parts/x.svelte"]),
    ).toEqual(["dev/room/board", "app/room/board"]);
    expect(
      affectedFilters(["platforms/web/app/src/routes/app/library/[packId]/+page.svelte"]),
    ).toEqual(["app/library"]);
    expect(affectedFilters(["platforms/web/app/src/routes/+page.svelte"])).toEqual(["landing"]);
  });

  it("audits nothing for a change outside the web", () => {
    expect(affectedFilters(["server/room/live/src/room.ts"])).toEqual([]);
  });
});
