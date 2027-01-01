import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Option } from "effect";
import type { JudgeRequest, JudgeVerdict } from "@partyround/game-sdk";
import { AiGenerationError } from "@partyround/server-ai-contract";
import { fakeAiGateway, fakeAiOperations } from "@partyround/server-ai-contract/testing";
import { AiRateLimitError, AnswerJudge } from "@partyround/server-room-contract";
import { fakeAiQuota } from "@partyround/server-room-contract/testing";
import { answerJudgeLive } from "./answer-judge";

const REQUEST: JudgeRequest = {
  id: "1:0:0:ben:0",
  question: "Which bird is the fastest in a dive?",
  answer: "Peregrine falcon",
  aliases: [],
  response: "falcon",
  locale: "en",
};

const judgeWith = (
  verdict: Effect.Effect<JudgeVerdict, AiGenerationError>,
  quota = fakeAiQuota(),
) => {
  const calls: Array<JudgeRequest> = [];
  const operations = fakeAiOperations({
    judgeAnswer: (request) => Effect.sync(() => calls.push(request)).pipe(Effect.andThen(verdict)),
  });
  const layer = answerJudgeLive().pipe(
    Layer.provide(Layer.merge(fakeAiGateway(Option.some(operations)), quota)),
  );
  return { layer, calls };
};

const judge = (ownerId = "ana") => AnswerJudge.use((service) => service.judge(REQUEST, ownerId));

describe("The room's answer judge", () => {
  it.effect("asks the model once for the same words", () => {
    const setup = judgeWith(Effect.succeed("yes"));
    return Effect.gen(function* () {
      expect(yield* judge()).toBe("yes");
      expect(yield* judge()).toBe("yes");
      expect(setup.calls).toHaveLength(1);
    }).pipe(Effect.provide(setup.layer));
  });

  it.effect("answers unsure without a model, over the quota or when the model fails", () =>
    Effect.gen(function* () {
      const noModel = answerJudgeLive().pipe(
        Layer.provide(Layer.merge(fakeAiGateway(Option.none()), fakeAiQuota())),
      );
      expect(yield* judge().pipe(Effect.provide(noModel))).toBe("unsure");

      const limited = fakeAiQuota({
        consume: () => Effect.fail(new AiRateLimitError({ retryAfterSeconds: 60 })),
      });
      const overQuota = judgeWith(Effect.succeed("yes"), limited);
      expect(yield* judge().pipe(Effect.provide(overQuota.layer))).toBe("unsure");
      expect(overQuota.calls).toEqual([]);

      const broken = judgeWith(Effect.fail(new AiGenerationError({ message: "x", attempt: 1 })));
      expect(yield* judge().pipe(Effect.provide(broken.layer))).toBe("unsure");
    }),
  );
});
