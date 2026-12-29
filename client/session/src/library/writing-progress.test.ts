import { describe, expect, it } from "vitest";
import {
  WRITING_DELAY_MS,
  WRITING_STEP_COUNT,
  WRITING_STEP_MS,
  writingProgressAt,
} from "./writing-progress";

describe("writingProgressAt", () => {
  it("types while a question is likely on its way", () => {
    expect(writingProgressAt(0)._tag).toBe("Typing");
    expect(writingProgressAt(WRITING_DELAY_MS - 1)._tag).toBe("Typing");
  });

  it("walks the writing steps, one per stretch, and holds on the last", () => {
    expect(writingProgressAt(WRITING_DELAY_MS)).toEqual({ _tag: "Writing", step: 0 });
    expect(writingProgressAt(WRITING_DELAY_MS + WRITING_STEP_MS)).toEqual({
      _tag: "Writing",
      step: 1,
    });
    expect(writingProgressAt(WRITING_DELAY_MS + 100 * WRITING_STEP_MS)).toEqual({
      _tag: "Writing",
      step: WRITING_STEP_COUNT - 1,
    });
  });
});
