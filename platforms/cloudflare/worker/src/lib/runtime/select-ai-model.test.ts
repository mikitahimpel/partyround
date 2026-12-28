import { describe, expect, it } from "@effect/vitest";
import { Option, Redacted } from "effect";
import { selectAiModel } from "./config";

const key = (value: string) => Option.some(Redacted.make(value));

describe("selectAiModel", () => {
  it("writes text with Claude whenever an Anthropic key is set", () => {
    const model = selectAiModel({ anthropic: key("anthropic"), google: key("google") });

    expect(Option.getOrThrow(model).provider).toBe("anthropic");
  });

  it("falls back to Gemini for text with only a Google key", () => {
    const model = selectAiModel({ anthropic: Option.none(), google: key("google") });

    expect(Option.getOrThrow(model).provider).toBe("google");
  });

  it("has no text model without either key", () => {
    expect(Option.isNone(selectAiModel({ anthropic: Option.none(), google: Option.none() }))).toBe(
      true,
    );
  });
});
