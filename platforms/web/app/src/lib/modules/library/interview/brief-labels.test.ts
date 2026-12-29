import { describe, expect, it } from "vitest";
import { BriefRow } from "@partyround/client-session";
import { BriefValue } from "@partyround/protocol-library";
import { rowValue, valueLabel } from "./brief-labels";

const { Words, Language, Size } = BriefValue.cases;

describe("brief labels", () => {
  it("says a size in the game's own items, and a language by its name", () => {
    expect(valueLabel(Size.make({ count: 12 }), "quiz")).toBe("12 questions");
    expect(valueLabel(Size.make({ count: 1 }), "who-am-i")).toBe("1 role");
    expect(valueLabel(Language.make({ language: "ru" }), "quiz")).toBe("Russian");
    expect(valueLabel(Words.make({ text: "Close friends" }), "quiz")).toBe("Close friends");
  });

  it("marks an assumed value as a default the host can change", () => {
    const row = BriefRow.cases.Assumed.make({
      topic: "length",
      value: Size.make({ count: 12 }),
    });
    expect(rowValue(row, "quiz")).toBe("12 questions, unless you say otherwise");
  });
});
