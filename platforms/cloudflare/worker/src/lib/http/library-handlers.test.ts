import { describe, expect, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { builtInSet } from "@partyround/game-board";
import { PackInterviewReply } from "@partyround/protocol-library";
import { makeTestApi } from "../../test-support/api-harness";
import { fakeAiGateway, fakeAiOperations, fakeRoomService } from "../../test-support/fakes";
import { guestUser, lobbyRoom, otherUser, owner } from "../../test-support/fixtures";

// The games' built-in packs are listed for everyone; these checks are about an account's own.
const ownedOnly = (packs: ReadonlyArray<{ readonly source: string }>) =>
  packs.filter((pack) => pack.source !== "built-in");

// The fake room service hands every new room this code.
const CREATED_CODE = "NEW123";

const rolesPack = {
  gameId: "who-am-i",
  title: "Heroes",
  language: "en",
  content: { roles: [{ name: "Batman" }, { name: "Robin" }] },
};

type Stored = { readonly id: string; readonly source: string };

describe("library over HTTP", () => {
  it.effect("lists one authoring guide per game", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const answer = yield* send({ path: "/library/games", userId: owner.id });
      expect(
        (answer.body as ReadonlyArray<{ gameId: string }>).map((guide) => guide.gameId),
      ).toEqual(["who-am-i", "quiz", "board"]);
    }),
  );

  it.effect("keeps packs to registered owners and answers 404 for anyone else's", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const guest = yield* send({
        method: "POST",
        path: "/packs",
        body: rolesPack,
        userId: guestUser.id,
      });
      expect(guest.status).toBe(403);
      const created = yield* send({
        method: "POST",
        path: "/packs",
        body: rolesPack,
        userId: owner.id,
      });
      expect(created.status).toBe(200);
      const { id, source } = created.body as Stored;
      expect(source).toBe("manual");
      const theirs = yield* send({ path: `/packs/${id}`, userId: otherUser.id });
      expect(theirs.status).toBe(404);
      const listed = yield* send({ path: "/packs?gameId=who-am-i", userId: owner.id });
      expect(ownedOnly(listed.body as ReadonlyArray<Stored>)).toHaveLength(1);
    }),
  );

  it.effect("answers 400 naming the field that breaks the game's rules", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const repeated = {
        ...rolesPack,
        content: { roles: [{ name: "Batman" }, { name: "batman" }] },
      };
      const answer = yield* send({
        method: "POST",
        path: "/packs",
        body: repeated,
        userId: owner.id,
      });
      expect(answer.status).toBe(400);
      expect(answer.body).toMatchObject({
        errors: [
          {
            path: ["payload", "content", "roles", 1, "name"],
            message: expect.stringContaining("already in the pack"),
          },
        ],
      });
    }),
  );

  it.effect("generates a draft pack without saving it", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const body = { gameId: "quiz", topic: "Kitchen", language: "en" };
      const answer = yield* send({
        method: "POST",
        path: "/packs/generate",
        body,
        userId: owner.id,
      });
      expect(answer.status).toBe(200);
      expect(answer.body).toMatchObject({ gameId: "quiz", content: { questions: [{ id: "q1" }] } });
      const listed = yield* send({ path: "/packs", userId: owner.id });
      expect(ownedOnly(listed.body as ReadonlyArray<{ readonly source: string }>)).toEqual([]);
    }),
  );

  it.effect("generates a board in one interview turn and refuses a reply without a plan", () =>
    Effect.gen(function* () {
      const set = builtInSet("en");
      const plan = PackInterviewReply.cases.Plan.make({
        message: "Here it is.",
        choices: [],
        brief: { entries: [], readyToWrite: true },
        plan: { gameId: "board", title: "Mixed", language: "en", content: { set } },
      });
      const planning = makeTestApi({
        ai: fakeAiGateway(
          Option.some(fakeAiOperations({ interviewPack: () => Effect.succeed(plan) })),
        ),
      });
      const body = { gameId: "board", topic: "Anything", language: "en" };
      const call = { method: "POST", path: "/packs/generate", body, userId: owner.id } as const;
      const answer = yield* planning(call);
      expect(answer.status).toBe(200);
      expect(answer.body).toMatchObject({ gameId: "board", content: { set: { id: set.id } } });
      const talking = yield* makeTestApi()(call);
      expect(talking.status).toBeGreaterThanOrEqual(400);
    }),
  );

  it.effect("plans a night and starts it in a room", () =>
    Effect.gen(function* () {
      const send = makeTestApi({
        rooms: fakeRoomService([lobbyRoom, { ...lobbyRoom, code: CREATED_CODE }]),
      });
      const pack = yield* send({
        method: "POST",
        path: "/packs",
        body: rolesPack,
        userId: owner.id,
      });
      const packId = (pack.body as Stored).id;
      const night = yield* send({
        method: "POST",
        path: "/game-nights",
        body: { title: "Friday", rounds: [{ gameId: "who-am-i", packId }] },
        userId: owner.id,
      });
      expect(night.status).toBe(200);
      const nightId = (night.body as Stored).id;
      const blocked = yield* send({ method: "DELETE", path: `/packs/${packId}`, userId: owner.id });
      expect(blocked.status).toBe(409);
      const started = yield* send({
        method: "POST",
        path: `/game-nights/${nightId}/start`,
        userId: owner.id,
      });
      expect(started.status).toBe(200);
      // A night opens as a room named after it, its first game started from the queue.
      expect(started.body).toMatchObject({ name: "Friday", mode: "who-am-i" });
    }),
  );

  it.effect("starts and ends any game in a room for its owner only", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const pack = yield* send({
        method: "POST",
        path: "/packs",
        body: rolesPack,
        userId: owner.id,
      });
      const packId = (pack.body as Stored).id;
      const path = `/rooms/${lobbyRoom.code}/sessions`;
      const body = { gameId: "who-am-i", packId };
      const stranger = yield* send({ method: "POST", path, body, userId: otherUser.id });
      expect(stranger.status).toBe(403);
      const started = yield* send({ method: "POST", path, body, userId: owner.id });
      expect(started.status).toBe(200);
      expect(started.body).toMatchObject({ gameId: "who-am-i", packId });
      const room = yield* send({ path: `/rooms/${lobbyRoom.code}`, userId: owner.id });
      expect(room.body).toMatchObject({ mode: "who-am-i", settings: { pack: { packId } } });
      const ended = yield* send({ method: "POST", path: `${path}/current/end`, userId: owner.id });
      expect(ended.status).toBe(200);
      expect(ended.body).toMatchObject({ gameId: "who-am-i", endedAt: 0 });
    }),
  );
});
