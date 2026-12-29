import { describe, expect, it, vi } from "@effect/vitest";
import { Effect, Option } from "effect";
import { PackInterviewReply, type PackInterviewTurn } from "@partyround/protocol-library";
import { AiGenerationError } from "@partyround/server-ai-contract";
import { AiRateLimitError } from "@partyround/server-room-contract";
import { makeTestApi, type ApiCall } from "../../test-support/api-harness";
import { fakeAiGateway, fakeAiOperations, fakeAiQuota } from "../../test-support/fakes";
import { guestUser, owner } from "../../test-support/fixtures";

const rolesPlan = {
  gameId: "who-am-i",
  title: "Heroes",
  language: "en",
  content: { roles: [{ name: "Batman" }, { name: "Robin" }] },
} as const;

const readyBrief = { entries: [], readyToWrite: true };

const firstTurn = { gameId: "who-am-i", locale: "en", messages: [] };

const interview = (body: unknown, userId: string = owner.id): ApiCall => ({
  method: "POST",
  path: "/packs/interview",
  body,
  userId,
});

const answeringWith = (reply: PackInterviewReply) =>
  fakeAiGateway(Option.some(fakeAiOperations({ interviewPack: () => Effect.succeed(reply) })));

describe("POST /packs/interview", () => {
  it.effect("asks the next question and spends the owner's interview quota", () =>
    Effect.gen(function* () {
      const consume = vi.fn(() => Effect.void);
      const send = makeTestApi({ quota: fakeAiQuota({ consume }) });
      const answer = yield* send(interview(firstTurn));
      expect(answer.status).toBe(200);
      expect(answer.body).toEqual({
        _tag: "Reply",
        message: "Who is playing?",
        choices: ["Friends", "Family"],
        brief: { entries: [], asking: "players", readyToWrite: false },
      });
      expect(consume).toHaveBeenCalledWith(owner.id, "pack-interview");
    }),
  );

  it.effect("passes the conversation and the current plan to the model", () =>
    Effect.gen(function* () {
      const seen: Array<PackInterviewTurn> = [];
      const reply = PackInterviewReply.cases.Plan.make({
        message: "Added Joker.",
        choices: [],
        brief: readyBrief,
        plan: { ...rolesPlan, content: { roles: [...rolesPlan.content.roles, { name: "Joker" }] } },
      });
      const ai = fakeAiGateway(
        Option.some(
          fakeAiOperations({
            interviewPack: (turn) => {
              seen.push(turn);
              return Effect.succeed(reply);
            },
          }),
        ),
      );
      const send = makeTestApi({ ai });
      const messages = [
        { role: "assistant", text: "Here is your pack." },
        { role: "user", text: "Add a villain" },
      ];
      const answer = yield* send(interview({ ...firstTurn, messages, plan: rolesPlan }));
      expect(answer.status).toBe(200);
      expect(answer.body).toMatchObject({ _tag: "Plan", plan: { title: "Heroes" } });
      expect(seen).toEqual([{ ...firstTurn, messages, plan: rolesPlan }]);
    }),
  );

  it.effect("returns the plan as the model service made it", () =>
    Effect.gen(function* () {
      const reply = PackInterviewReply.cases.Plan.make({
        message: "Ready.",
        choices: ["Make it harder"],
        brief: readyBrief,
        plan: rolesPlan,
      });
      const answer = yield* makeTestApi({ ai: answeringWith(reply) })(interview(firstTurn));
      expect(answer.body).toEqual({ ...reply });
    }),
  );

  it.effect("refuses guests, a plan of another game and an overlong conversation", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const guest = yield* send(interview(firstTurn, guestUser.id));
      expect(guest.status).toBe(403);
      const otherGame = yield* send(interview({ ...firstTurn, gameId: "quiz", plan: rolesPlan }));
      expect(otherGame.status).toBe(400);
      const messages = Array.from({ length: 41 }, () => ({ role: "user", text: "More" }));
      const overlong = yield* send(interview({ ...firstTurn, messages }));
      expect(overlong.status).toBe(400);
    }),
  );

  it.effect("answers 429 when the owner is out of quota and 503 when the model fails", () =>
    Effect.gen(function* () {
      const limited = makeTestApi({
        quota: fakeAiQuota({
          consume: () => Effect.fail(new AiRateLimitError({ retryAfterSeconds: 30 })),
        }),
      });
      expect((yield* limited(interview(firstTurn))).status).toBe(429);
      const failing = fakeAiOperations({
        interviewPack: () => Effect.fail(new AiGenerationError({ message: "bad", attempt: 2 })),
      });
      const broken = makeTestApi({ ai: fakeAiGateway(Option.some(failing)) });
      expect((yield* broken(interview(firstTurn))).status).toBe(503);
    }),
  );

  it.effect("answers 400 without spending quota when AI is not configured", () =>
    Effect.gen(function* () {
      const consume = vi.fn(() => Effect.void);
      const send = makeTestApi({
        ai: fakeAiGateway(Option.none()),
        quota: fakeAiQuota({ consume }),
      });
      expect((yield* send(interview(firstTurn))).status).toBe(400);
      expect(consume).not.toHaveBeenCalled();
    }),
  );
});
