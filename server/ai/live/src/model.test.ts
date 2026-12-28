import { describe, expect, it } from "vitest";
import { DEFAULT_AI_MODELS, resolveAiModel } from "./model";

describe("resolveAiModel", () => {
  it("uses provider defaults", () => {
    expect(resolveAiModel({ provider: "anthropic", apiKey: "key" })).toBe(
      DEFAULT_AI_MODELS.anthropic,
    );
    expect(resolveAiModel({ provider: "google", apiKey: "key" })).toBe(DEFAULT_AI_MODELS.google);
  });

  it("uses configured model overrides", () => {
    expect(resolveAiModel({ provider: "google", apiKey: "key", model: "custom" })).toBe("custom");
  });
});
