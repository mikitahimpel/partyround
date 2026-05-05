import { afterEach, describe, expect, it, vi } from "vitest";
import { Effect } from "effect";
import { AiModelService, makeAiModelLayer } from "./model-client";

const generateWithLayer = (layer: ReturnType<typeof makeAiModelLayer>, prompt: string) =>
  Effect.gen(function* () {
    const model = yield* AiModelService;
    return yield* model.generateText(prompt, { maxOutputTokens: 123 });
  }).pipe(Effect.provide(layer), Effect.runPromise);

describe("AiModelService", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calls Anthropic with the default Claude model", async () => {
    const fetchMock = vi.fn(async () => Response.json({ content: [{ text: "anthropic result" }] }));
    vi.stubGlobal("fetch", fetchMock);

    const text = await generateWithLayer(
      makeAiModelLayer({ provider: "anthropic", apiKey: "anthropic-key" }),
      "make a quiz",
    );

    expect(text).toBe("anthropic result");
    expect(fetchMock).toHaveBeenCalledOnce();

    const [url, init] = fetchMock.mock.calls[0]! as unknown as [string, RequestInit];
    expect(url).toBe("https://api.anthropic.com/v1/messages");
    expect(init.headers).toMatchObject({
      "x-api-key": "anthropic-key",
      "anthropic-version": "2023-06-01",
    });
    expect(JSON.parse(init.body as string)).toMatchObject({
      model: "claude-sonnet-4-20250514",
      max_tokens: 123,
      messages: [{ role: "user", content: "make a quiz" }],
    });
  });

  it("calls Google with the default Gemini model", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({
        candidates: [{ content: { parts: [{ text: "google result" }] } }],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const text = await generateWithLayer(
      makeAiModelLayer({ provider: "google", apiKey: "google-key" }),
      "make roles",
    );

    expect(text).toBe("google result");
    expect(fetchMock).toHaveBeenCalledOnce();

    const [url, init] = fetchMock.mock.calls[0]! as unknown as [string, RequestInit];
    expect(url).toContain(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
    );
    expect(url).toContain("key=google-key");
    expect(JSON.parse(init.body as string)).toMatchObject({
      contents: [{ parts: [{ text: "make roles" }] }],
      generationConfig: { maxOutputTokens: 123 },
    });
  });
});
