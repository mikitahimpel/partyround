import { describe, expect, it, vi } from "@effect/vitest";
import { Effect } from "effect";
import { Admission } from "@partyround/server-room-contract";
import { makeTestApi } from "../../test-support/api-harness";
import { fakeAuthService, fakeRoomGateway, fakeRoomService } from "../../test-support/fakes";
import { guestUser, lobbyRoom, otherUser, owner } from "../../test-support/fixtures";

const createBody = { name: "Friday", mode: "quiz", settings: { maxPlayers: 6 } };

describe("POST /rooms", () => {
  it.effect("creates a room for a registered user", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const answer = yield* send({
        method: "POST",
        path: "/rooms",
        body: createBody,
        userId: owner.id,
      });
      expect(answer.status).toBe(200);
      expect(answer.body).toMatchObject({ name: "Friday", createdBy: owner.id, code: "NEW123" });
    }),
  );

  it.effect("rejects an anonymous request", () =>
    Effect.gen(function* () {
      const answer = yield* makeTestApi()({ method: "POST", path: "/rooms", body: createBody });
      expect(answer.status).toBe(401);
      expect(answer.body).toMatchObject({ _tag: "Unauthorized" });
    }),
  );

  it.effect("prevents guests from creating rooms to bypass account AI quotas", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const answer = yield* send({
        method: "POST",
        path: "/rooms",
        body: createBody,
        userId: guestUser.id,
      });
      expect(answer.status).toBe(403);
    }),
  );

  it.effect("rejects invalid room limits and unknown fields", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const tooMany = { ...createBody, settings: { maxPlayers: 99 } };
      const extra = { ...createBody, admin: true };
      const limits = yield* send({
        method: "POST",
        path: "/rooms",
        body: tooMany,
        userId: owner.id,
      });
      const unknown = yield* send({
        method: "POST",
        path: "/rooms",
        body: extra,
        userId: owner.id,
      });
      expect(limits.status).toBe(400);
      expect(unknown.status).toBe(400);
    }),
  );
});

describe("GET /rooms", () => {
  it.effect("lists the rooms the user created", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const mine = yield* send({ path: "/rooms", userId: owner.id });
      const theirs = yield* send({ path: "/rooms", userId: otherUser.id });
      expect(mine.body).toEqual([lobbyRoom]);
      expect(theirs.body).toEqual([]);
    }),
  );
});

describe("GET /rooms/:code", () => {
  it.effect("returns a room without a session", () =>
    Effect.gen(function* () {
      const answer = yield* makeTestApi()({ path: "/rooms/ABC123" });
      expect(answer).toEqual({ status: 200, body: lobbyRoom });
    }),
  );

  it.effect("answers 404 for an unknown room", () =>
    Effect.gen(function* () {
      const answer = yield* makeTestApi()({ path: "/rooms/NOPE00" });
      expect(answer.status).toBe(404);
      expect(answer.body).toMatchObject({ _tag: "NotFound", message: "Room not found" });
    }),
  );
});

describe("PUT /rooms/:code", () => {
  it.effect("lets the owner rename the room", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const answer = yield* send({
        method: "PUT",
        path: "/rooms/ABC123",
        body: { name: "Renamed" },
        userId: owner.id,
      });
      expect(answer.body).toMatchObject({ name: "Renamed" });
    }),
  );

  it.effect("refuses another user", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const answer = yield* send({
        method: "PUT",
        path: "/rooms/ABC123",
        body: { name: "Mine now" },
        userId: otherUser.id,
      });
      expect(answer.status).toBe(403);
    }),
  );

  it.effect("rejects invalid fields", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const answer = yield* send({
        method: "PUT",
        path: "/rooms/ABC123",
        body: { status: "deleted" },
        userId: owner.id,
      });
      expect(answer.status).toBe(400);
    }),
  );
});

const joinBody = { code: "ABC123", displayName: "Alice" };

const joinHarness = (admission: Admission, room = lobbyRoom) => {
  const createGuestSession = vi.fn(() =>
    Effect.succeed({ userId: "guest-1", token: "guest-token" }),
  );
  const admissionCheck = vi.fn(() => Effect.succeed(admission));
  const send = makeTestApi({
    auth: fakeAuthService({ createGuestSession }),
    gateway: fakeRoomGateway({ admission: admissionCheck }),
    rooms: fakeRoomService([room]),
  });
  return { send, createGuestSession, admissionCheck };
};

describe("POST /rooms/:code/join", () => {
  it.effect("creates a guest session after status and admission checks pass", () =>
    Effect.gen(function* () {
      const { send, createGuestSession } = joinHarness(Admission.Admitted());
      const answer = yield* send({ method: "POST", path: "/rooms/ABC123/join", body: joinBody });
      expect(answer.status).toBe(200);
      expect(answer.body).toEqual({ room: lobbyRoom, userId: "guest-1", token: "guest-token" });
      expect(createGuestSession).toHaveBeenCalledWith("Alice");
    }),
  );

  it.effect("does not ask the room when its status is not joinable", () =>
    Effect.gen(function* () {
      const active = { ...lobbyRoom, status: "active" as const };
      const { send, createGuestSession, admissionCheck } = joinHarness(
        Admission.Admitted(),
        active,
      );
      const answer = yield* send({ method: "POST", path: "/rooms/ABC123/join", body: joinBody });
      expect(answer.status).toBe(409);
      expect(answer.body).toMatchObject({ message: "Room is not accepting players" });
      expect(admissionCheck).not.toHaveBeenCalled();
      expect(createGuestSession).not.toHaveBeenCalled();
    }),
  );

  it.effect("refuses a full room", () =>
    Effect.gen(function* () {
      const { send, createGuestSession } = joinHarness(Admission.RoomFull());
      const answer = yield* send({ method: "POST", path: "/rooms/ABC123/join", body: joinBody });
      expect(answer.status).toBe(409);
      expect(answer.body).toMatchObject({ message: "Room is full" });
      expect(createGuestSession).not.toHaveBeenCalled();
    }),
  );

  it.effect("refuses a closed room", () =>
    Effect.gen(function* () {
      const { send } = joinHarness(Admission.Closed());
      const answer = yield* send({ method: "POST", path: "/rooms/ABC123/join", body: joinBody });
      expect(answer.body).toMatchObject({ message: "Room is not accepting players" });
    }),
  );

  it.effect("tells a newcomer the game has started, as its own error", () =>
    Effect.gen(function* () {
      const { send, createGuestSession } = joinHarness(Admission.GameInProgress());
      const answer = yield* send({ method: "POST", path: "/rooms/ABC123/join", body: joinBody });
      expect(answer.status).toBe(409);
      expect(answer.body).toMatchObject({
        _tag: "GameInProgress",
        message: "The game has already started",
      });
      expect(createGuestSession).not.toHaveBeenCalled();
    }),
  );

  it.effect("rejects an invalid display name before any check", () =>
    Effect.gen(function* () {
      const { send, admissionCheck } = joinHarness(Admission.Admitted());
      const body = { displayName: "x".repeat(41) };
      const answer = yield* send({ method: "POST", path: "/rooms/ABC123/join", body });
      expect(answer.status).toBe(400);
      expect(admissionCheck).not.toHaveBeenCalled();
    }),
  );
});
