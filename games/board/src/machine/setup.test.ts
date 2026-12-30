import { describe, expect, it } from "vitest";
import { initialState } from "./setup";

const setOf = (state: ReturnType<typeof initialState>) =>
  state._tag === "Setup" ? state.set : null;

describe("the board's opening set", () => {
  it("is in the room's language", () => {
    expect(setOf(initialState({ language: "ru" }))?.locale).toBe("ru");
    expect(setOf(initialState({ language: "en" }))?.locale).toBe("en");
  });

  it("follows a set named outright over the room's language", () => {
    expect(setOf(initialState({ locale: "en", language: "ru" }))?.locale).toBe("en");
  });

  it("is English when nothing says otherwise", () => {
    expect(setOf(initialState({}))?.locale).toBe("en");
  });
});
