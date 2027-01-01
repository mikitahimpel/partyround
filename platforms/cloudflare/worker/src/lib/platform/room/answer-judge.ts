import { Effect, Layer, Option } from "effect";
import type { JudgeRequest, JudgeVerdict } from "@partyround/game-sdk";
import { AiGateway } from "@partyround/server-ai-contract";
import { AiQuota, AnswerJudge } from "@partyround/server-room-contract";

const UNSURE: JudgeVerdict = "unsure";

// The same words typed for the same question get the same call, without another model call.
const cacheKeyOf = (request: JudgeRequest) =>
  JSON.stringify([request.question, request.response.trim().toLowerCase()]);

/**
 * The AI judge over the configured model and the room host's quota. Without a model, over the
 * quota or on any failure it answers "unsure", and the players vote.
 */
export const answerJudgeLive = (cache: Map<string, JudgeVerdict> = new Map()) =>
  Layer.effect(
    AnswerJudge,
    Effect.gen(function* () {
      const gateway = yield* AiGateway;
      const quota = yield* AiQuota;

      const ask = Effect.fnUntraced(function* (request: JudgeRequest, ownerId: string) {
        if (Option.isNone(gateway.operations)) return UNSURE;
        yield* quota.consume(ownerId, "judge-answer");
        return yield* gateway.operations.value.judgeAnswer(request);
      });

      const judge = Effect.fn("AnswerJudge.judge")(function* (
        request: JudgeRequest,
        ownerId: string,
      ) {
        const key = cacheKeyOf(request);
        const known = cache.get(key);
        if (known !== undefined) return known;
        const verdict = yield* ask(request, ownerId).pipe(
          Effect.catch((error) =>
            Effect.logWarning("The answer judge failed; the players vote", error).pipe(
              Effect.as(UNSURE),
            ),
          ),
        );
        if (verdict !== UNSURE) cache.set(key, verdict);
        return verdict;
      });

      return AnswerJudge.of({ judge });
    }),
  );
