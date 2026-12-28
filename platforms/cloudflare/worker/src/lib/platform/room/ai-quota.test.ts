import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { fakeRoomNamespace } from "../../../test-support/room-namespace";
import { AiQuota } from "@partyround/server-room-contract";
import { AiQuotaLive } from "./ai-quota";

const consume = (answer: (request: Request) => Response) => {
  const room = fakeRoomNamespace(answer);
  const effect = AiQuota.use((quota) => quota.consume("user-1", "generate-quiz")).pipe(
    Effect.provide(AiQuotaLive),
    Effect.provide(room.layer),
  );
  return { room, effect };
};

describe("AiQuota.consume", () => {
  it.effect("spends one request from the user's quota object", () => {
    const { room, effect } = consume(() => new Response(null, { status: 204 }));
    return Effect.gen(function* () {
      yield* effect;
      const request = room.roomFetch.mock.calls[0]![0];
      expect(room.idFromName).toHaveBeenCalledWith("ai-quota:user-1");
      expect(request.method).toBe("POST");
      expect(new URL(request.url).pathname).toBe("/internal/ai-quota/generate-quiz");
    });
  });

  it.effect("fails with the retry delay when the quota is spent", () => {
    const { effect } = consume(() => Response.json({ retryAfterSeconds: 12.2 }, { status: 429 }));
    return Effect.gen(function* () {
      const error = yield* Effect.flip(effect);
      expect(error).toMatchObject({ _tag: "AiRateLimitError", retryAfterSeconds: 13 });
    });
  });

  it.effect("falls back to a minute when the delay is unreadable", () => {
    const { effect } = consume(() => new Response("nope", { status: 429 }));
    return Effect.gen(function* () {
      const error = yield* Effect.flip(effect);
      expect(error).toMatchObject({ retryAfterSeconds: 60 });
    });
  });
});
