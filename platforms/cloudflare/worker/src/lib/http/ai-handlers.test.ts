import { describe, expect, it, vi } from "@effect/vitest";
import { Effect, Option } from "effect";
import { AiGenerationError } from "@partyround/server-ai-contract";
import { AiRateLimitError } from "@partyround/server-room-contract";
import { makeTestApi } from "../../test-support/api-harness";
import { fakeAiGateway, fakeAiOperations, fakeAiQuota } from "../../test-support/fakes";
import { otherUser, owner, sampleQuestion } from "../../test-support/fixtures";

const quizConfig = {
  primaryTheme: "Capitals",
  category: "geography",
  difficulty: "easy",
  teamMode: "ffa",
  questionCount: 5,
};

const post = (path: string, body: unknown, userId = owner.id) => ({
  method: "POST",
  path: `/rooms/ABC123/${path}`,
  body,
  userId,
});

describe("POST /rooms/:code/suggest-roles", () => {
  it.effect("returns suggestions for the room owner and spends quota", () =>
    Effect.gen(function* () {
      const consume = vi.fn(() => Effect.void);
      const send = makeTestApi({ quota: fakeAiQuota({ consume }) });
      const answer = yield* send(post("suggest-roles", { theme: "Science" }));
      expect(answer).toEqual({ status: 200, body: ["Albert Einstein"] });
      expect(consume).toHaveBeenCalledWith(owner.id, "suggest-roles");
    }),
  );

  it.effect("answers 503 before spending quota when no provider is configured", () =>
    Effect.gen(function* () {
      const consume = vi.fn(() => Effect.void);
      const send = makeTestApi({
        ai: fakeAiGateway(Option.none()),
        quota: fakeAiQuota({ consume }),
      });
      const answer = yield* send(post("suggest-roles", {}));
      expect(answer.status).toBe(503);
      expect(consume).not.toHaveBeenCalled();
    }),
  );

  it.effect("rejects an oversized theme", () =>
    Effect.gen(function* () {
      const answer = yield* makeTestApi()(post("suggest-roles", { theme: "x".repeat(201) }));
      expect(answer.status).toBe(400);
    }),
  );

  it.effect("refuses someone else's room", () =>
    Effect.gen(function* () {
      const answer = yield* makeTestApi()(post("suggest-roles", {}, otherUser.id));
      expect(answer.status).toBe(403);
    }),
  );

  it.effect("answers 429 with the retry delay when the quota is spent", () =>
    Effect.gen(function* () {
      const limited = new AiRateLimitError({ retryAfterSeconds: 42 });
      const send = makeTestApi({ quota: fakeAiQuota({ consume: () => Effect.fail(limited) }) });
      const answer = yield* send(post("suggest-roles", {}));
      expect(answer.status).toBe(429);
      expect(answer.body).toMatchObject({ _tag: "RateLimited", retryAfterSeconds: 42 });
    }),
  );
});

describe("POST /rooms/:code/generate-quiz", () => {
  it.effect("drafts a quiz for the owner in the requested locale", () =>
    Effect.gen(function* () {
      const draftQuiz = vi.fn(() =>
        Effect.succeed({ questions: [sampleQuestion], coverImageUrl: "data:image/svg+xml,x" }),
      );
      const send = makeTestApi({
        ai: fakeAiGateway(Option.some(fakeAiOperations({ draftQuiz }))),
      });
      const answer = yield* send(post("generate-quiz", { config: quizConfig, locale: "ru" }));
      expect(answer.body).toEqual({
        questions: [sampleQuestion],
        coverImageUrl: "data:image/svg+xml,x",
      });
      expect(draftQuiz).toHaveBeenCalledWith({
        userId: owner.id,
        config: quizConfig,
        locale: "ru",
      });
    }),
  );

  it.effect("rejects an out-of-range question count", () =>
    Effect.gen(function* () {
      const config = { ...quizConfig, questionCount: 99 };
      const answer = yield* makeTestApi()(post("generate-quiz", { config }));
      expect(answer.status).toBe(400);
    }),
  );
});

describe("POST /rooms/:code/quiz-chat", () => {
  it.effect("relays the chat reply", () =>
    Effect.gen(function* () {
      const messages = [{ role: "user", content: "Make it harder" }];
      const answer = yield* makeTestApi()(post("quiz-chat", { messages }));
      expect(answer).toEqual({ status: 200, body: { reply: "Done" } });
    }),
  );

  it.effect("rejects an excessive chat history", () =>
    Effect.gen(function* () {
      const messages = Array.from({ length: 21 }, () => ({ role: "user", content: "hi" }));
      const answer = yield* makeTestApi()(post("quiz-chat", { messages }));
      expect(answer.status).toBe(400);
    }),
  );
});

describe("POST /rooms/:code/signal-deck", () => {
  it.effect("returns an AI deck for the owner and spends quota", () =>
    Effect.gen(function* () {
      const consume = vi.fn(() => Effect.void);
      const send = makeTestApi({ quota: fakeAiQuota({ consume }) });
      const answer = yield* send(post("signal-deck", { theme: "Space", locale: "ru" }));
      expect(answer.status).toBe(200);
      expect(answer.body).toMatchObject({ source: "ai", deck: { id: "ai:test", locale: "ru" } });
      expect(consume).toHaveBeenCalledWith(owner.id, "signal-deck");
    }),
  );

  it.effect("falls back to a built-in deck without spending quota when AI is off", () =>
    Effect.gen(function* () {
      const consume = vi.fn(() => Effect.void);
      const send = makeTestApi({
        ai: fakeAiGateway(Option.none()),
        quota: fakeAiQuota({ consume }),
      });
      const answer = yield* send(post("signal-deck", { theme: "Space" }));
      expect(answer.body).toMatchObject({ source: "built-in", deck: { id: "en-home" } });
      expect(consume).not.toHaveBeenCalled();
    }),
  );

  it.effect("falls back to a built-in deck when generation fails", () =>
    Effect.gen(function* () {
      const failure = new AiGenerationError({ message: "bad JSON", attempt: 2 });
      const generateSignalDeck = () => Effect.fail(failure);
      const send = makeTestApi({
        ai: fakeAiGateway(Option.some(fakeAiOperations({ generateSignalDeck }))),
      });
      const answer = yield* send(post("signal-deck", { theme: "Космос", locale: "ru" }));
      expect(answer.body).toMatchObject({ source: "built-in", deck: { locale: "ru" } });
    }),
  );

  it.effect("refuses someone else's room and an empty theme", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      expect((yield* send(post("signal-deck", { theme: "Space" }, otherUser.id))).status).toBe(403);
      expect((yield* send(post("signal-deck", { theme: "" }))).status).toBe(400);
    }),
  );
});
