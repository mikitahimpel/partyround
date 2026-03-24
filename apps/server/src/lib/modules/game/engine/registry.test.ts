import { describe, it, expect } from "vitest";
import { getEngineLayer } from "./registry";
import { WhoAmIEngineLive } from "./who-am-i";
import { QuizEngineLive } from "./quiz";

describe("getEngineLayer", () => {
  it("returns WhoAmIEngineLive for who-am-i mode", () => {
    expect(getEngineLayer("who-am-i")).toBe(WhoAmIEngineLive);
  });

  it("returns QuizEngineLive for quiz mode", () => {
    expect(getEngineLayer("quiz")).toBe(QuizEngineLive);
  });

  it("defaults to WhoAmIEngineLive for unknown mode", () => {
    expect(getEngineLayer("unknown" as any)).toBe(WhoAmIEngineLive);
  });
});
