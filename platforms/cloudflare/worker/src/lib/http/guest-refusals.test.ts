import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { pngSample } from "@partyround/server-images/testing";
import { makeTestApi, type ApiCall } from "../../test-support/api-harness";
import { guestUser, lobbyRoom, owner } from "../../test-support/fixtures";
import { GuestRefusal } from "./room-access";

const rolesPack = {
  gameId: "who-am-i",
  title: "Heroes",
  language: "en",
  content: { roles: [{ name: "Batman" }, { name: "Robin" }] },
};

type Stored = { readonly id: string };
type Call = Omit<ApiCall, "userId">;

// Every endpoint that needs an account, each with a payload that would pass for its owner,
// so the guest guard is the only thing that can refuse it.
const guardedCalls = (ids: { packId: string; nightId: string; imageId: string }) => {
  const night = { title: "Friday", rounds: [{ gameId: "who-am-i", packId: ids.packId }] };
  const room = lobbyRoom.code;
  const calls: ReadonlyArray<readonly [Call, GuestRefusal]> = [
    [
      {
        method: "POST",
        path: "/rooms",
        body: { name: "Mine", mode: "quiz", settings: { maxPlayers: 6 } },
      },
      GuestRefusal.createRoom,
    ],
    [{ method: "GET", path: "/packs?gameId=who-am-i" }, GuestRefusal.useLibrary],
    [{ method: "POST", path: "/packs", body: rolesPack }, GuestRefusal.useLibrary],
    [
      {
        method: "POST",
        path: "/packs/generate",
        body: { gameId: "who-am-i", topic: "Space", language: "en" },
      },
      GuestRefusal.generatePack,
    ],
    [
      {
        method: "POST",
        path: "/packs/interview",
        body: { gameId: "who-am-i", locale: "en", messages: [] },
      },
      GuestRefusal.generatePack,
    ],
    [{ method: "GET", path: `/packs/${ids.packId}` }, GuestRefusal.useLibrary],
    [{ method: "PUT", path: `/packs/${ids.packId}`, body: rolesPack }, GuestRefusal.useLibrary],
    [{ method: "DELETE", path: `/packs/${ids.packId}` }, GuestRefusal.useLibrary],
    [{ method: "POST", path: `/packs/${ids.packId}/duplicate` }, GuestRefusal.useLibrary],
    [{ method: "GET", path: "/game-nights" }, GuestRefusal.planNights],
    [{ method: "POST", path: "/game-nights", body: night }, GuestRefusal.planNights],
    [{ method: "GET", path: `/game-nights/${ids.nightId}` }, GuestRefusal.planNights],
    [{ method: "PUT", path: `/game-nights/${ids.nightId}`, body: night }, GuestRefusal.planNights],
    [{ method: "DELETE", path: `/game-nights/${ids.nightId}` }, GuestRefusal.planNights],
    [{ method: "POST", path: `/game-nights/${ids.nightId}/start` }, GuestRefusal.planNights],
    [
      { method: "POST", path: `/rooms/${room}/pack`, body: { packId: ids.packId } },
      GuestRefusal.planNights,
    ],
    [{ method: "POST", path: `/rooms/${room}/next-game` }, GuestRefusal.planNights],
    [{ method: "POST", path: `/rooms/${room}/previous-game` }, GuestRefusal.planNights],
    [
      {
        method: "POST",
        path: "/images?alt=A%20fox",
        bytes: new Uint8Array(pngSample()),
        headers: { "content-type": "image/png" },
      },
      GuestRefusal.uploadImage,
    ],
    [
      { method: "POST", path: "/images/generate", body: { prompt: "A fox" } },
      GuestRefusal.generateImage,
    ],
    [{ method: "DELETE", path: `/images/${ids.imageId}` }, GuestRefusal.removeImage],
  ];
  return calls;
};

describe("what a guest may not do", () => {
  it.effect("refuses each account-only endpoint with 403 and its own message", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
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
      const image = yield* send({
        method: "POST",
        path: "/images?alt=A%20fox",
        bytes: new Uint8Array(pngSample()),
        headers: { "content-type": "image/png" },
        userId: owner.id,
      });
      const ids = {
        packId,
        nightId: (night.body as Stored).id,
        imageId: (image.body as Stored).id,
      };

      for (const [call, refusal] of guardedCalls(ids)) {
        const answer = yield* send({ ...call, userId: guestUser.id });
        expect({
          call: `${call.method} ${call.path}`,
          status: answer.status,
          body: answer.body,
        }).toMatchObject({ status: 403, body: { message: refusal } });
      }
    }),
  );

  it.effect("lets a guest read the room it plays in", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const room = yield* send({ path: `/rooms/${lobbyRoom.code}`, userId: guestUser.id });
      expect(room.status).toBe(200);
      const rooms = yield* send({ path: "/rooms", userId: guestUser.id });
      expect(rooms.status).toBe(200);
    }),
  );
});
