import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Stream } from "effect";
import { LanguageModel } from "effect/ai";
import type { JudgeRequest } from "@partyround/game-sdk";
import { AnswerJudgeService, buildJudgePrompt } from "./answer-judge";
import { textResponseParts } from "./model";

const REQUEST: JudgeRequest = {
  id: "1:0:0:ana:0",
  question: "Who painted the Mona Lisa?",
  answer: "Leonardo da Vinci",
  aliases: ["Leonardo"],
  response: "Leonardo da Vinchi",
  locale: "en",
};

// Answers every call with `text` and counts the calls.
const modelAnswering = (text: string) => {
  const calls: Array<string> = [];
  const model = Layer.effect(
    LanguageModel.LanguageModel,
    LanguageModel.make({
      generateText: () => {
        calls.push(text);
        return Effect.succeed(textResponseParts(text));
      },
      streamText: () => Stream.empty,
    }),
  );
  return { layer: AnswerJudgeService.layer.pipe(Layer.provide(model)), calls };
};

const judge = (request: JudgeRequest) =>
  AnswerJudgeService.use((service) => service.judge(request));

describe("AnswerJudgeService", () => {
  it.effect("returns the model's verdict in one call", () => {
    const model = modelAnswering(JSON.stringify({ verdict: "yes" }));
    return Effect.gen(function* () {
      expect(yield* judge(REQUEST)).toBe("yes");
      expect(model.calls).toHaveLength(1);
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("fails on a verdict outside yes, no and unsure, so the caller can vote", () => {
    const model = modelAnswering(JSON.stringify({ verdict: "probably" }));
    return Effect.gen(function* () {
      const error = yield* Effect.flip(judge(REQUEST));
      expect(error._tag).toBe("AiGenerationError");
      expect(model.calls).toHaveLength(1);
    }).pipe(Effect.provide(model.layer));
  });

  it("tells the model the question, the answers it accepts and the player's words", () => {
    const prompt = buildJudgePrompt(REQUEST);
    expect(prompt).toContain('"Who painted the Mona Lisa?"');
    expect(prompt).toContain('Also accepted: "Leonardo"');
    expect(prompt).toContain('"Leonardo da Vinchi"');
    expect(prompt).toContain("in English");
  });
});
