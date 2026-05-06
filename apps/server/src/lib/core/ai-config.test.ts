import { describe, expect, it } from "vitest";
import type { Env } from "../../env";
import { getAiConfig } from "./ai-config";

const makeEnv = (overrides: Partial<Env>): Env => overrides as Env;

describe("getAiConfig", () => {
  it("uses Google when a Google AI key is configured", () => {
    const config = getAiConfig(
      makeEnv({
        GOOGLE_AI_API_KEY: "google-key",
        ANTHROPIC_API_KEY: "anthropic-key",
      }),
    );

    expect(config).toEqual({ provider: "google", apiKey: "google-key" });
  });

  it("falls back to Anthropic when only an Anthropic key is configured", () => {
    const config = getAiConfig(makeEnv({ ANTHROPIC_API_KEY: "anthropic-key" }));

    expect(config).toEqual({ provider: "anthropic", apiKey: "anthropic-key" });
  });

  it("returns null without an AI provider key", () => {
    expect(getAiConfig(makeEnv({}))).toBeNull();
  });
});
