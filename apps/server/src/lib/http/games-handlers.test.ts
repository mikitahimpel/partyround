import { describe, expect, it, vi } from "@effect/vitest";
import { Effect } from "effect";
import { RoomAccessDeniedError } from "../modules/room";
import { makeTestApi } from "../../test-support/api-harness";
import { fakeRoomGateway } from "../../test-support/fakes";
import { emptyRoomState, owner } from "../../test-support/fixtures";

describe("GET /rooms/:code/state", () => {
  it.effect("returns the room's state and forwards the caller's credentials", () =>
    Effect.gen(function* () {
      const state = vi.fn((_code: string, _headers: Headers) => Effect.succeed(emptyRoomState));
      const send = makeTestApi({ gateway: fakeRoomGateway({ state }) });
      const answer = yield* send({
        path: "/rooms/ABC123/state",
        headers: { authorization: "Bearer guest-token" },
      });
      expect(answer).toEqual({ status: 200, body: emptyRoomState });
      expect(state.mock.calls[0]?.[0]).toBe("ABC123");
      expect(state.mock.calls[0]?.[1].get("authorization")).toBe("Bearer guest-token");
    }),
  );

  it.effect("passes a refusal from the room through as 403", () =>
    Effect.gen(function* () {
      const denied = new RoomAccessDeniedError({ message: "Not allowed for this room" });
      const send = makeTestApi({
        gateway: fakeRoomGateway({ state: () => Effect.fail(denied) }),
      });
      const answer = yield* send({ path: "/rooms/ABC123/state", userId: owner.id });
      expect(answer.status).toBe(403);
    }),
  );
});
