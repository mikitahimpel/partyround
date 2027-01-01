import { describe, expect, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { TestClock } from "effect/testing";
import { memoryDisplayService } from "./testing/display-fakes";
import { DisplayService, LINK_CODE_TTL_MS, PAIRING_CODE_TTL_MS } from "./display-service";

const HOST = "host-1";
const QUIZ_NIGHT = { code: "QUIZ1", name: "Quiz night", mode: "quiz" } as const;
const BOARD = { code: "BRD22", name: "Board night", mode: "board" } as const;
// The scripted secrets hand out these codes in turn: the pairing code, then the link code.
const LINK_CODE = "P4RT9Z";

const service = () =>
  memoryDisplayService(["K7M2QX", LINK_CODE], {
    [HOST]: { name: "Mikita", rooms: [QUIZ_NIGHT, BOARD] },
  });

// A registered TV, linked to HOST through the code it showed.
const linkedTv = Effect.gen(function* () {
  const displays = yield* DisplayService;
  const tv = yield* displays.register();
  const { code } = yield* displays.startLink(tv.displayId, tv.token);
  yield* displays.confirmLink(HOST, code);
  return tv;
});

describe("DisplayService linking", () => {
  it.effect("links a TV to the host who confirms its code", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* displays.register();
      const link = yield* displays.startLink(tv.displayId, tv.token);
      expect(link).toEqual({ code: LINK_CODE, expiresAt: LINK_CODE_TTL_MS });
      const linked = yield* displays.confirmLink(HOST, LINK_CODE);
      expect(linked).toEqual({ displayId: tv.displayId, linkedAt: 0, roomCode: null });
      expect(yield* displays.linked(HOST)).toEqual([linked]);
      const reused = yield* Effect.flip(displays.confirmLink("someone-else", LINK_CODE));
      expect(reused._tag).toBe("PairingCodeNotFoundError");
    }).pipe(Effect.provide(service())),
  );

  it.effect("refuses a link code once it expired", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* displays.register();
      yield* displays.startLink(tv.displayId, tv.token);
      yield* TestClock.adjust(LINK_CODE_TTL_MS);
      const late = yield* Effect.flip(displays.confirmLink(HOST, LINK_CODE));
      expect(late._tag).toBe("PairingCodeNotFoundError");
    }).pipe(Effect.provide(service())),
  );

  it.effect("offers the host's rooms while none is open", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* linkedTv;
      expect(yield* displays.pairing(tv.displayId, tv.token)).toEqual({
        _tag: "Linked",
        owner: { name: "Mikita" },
        rooms: [QUIZ_NIGHT, BOARD],
      });
    }).pipe(Effect.provide(service())),
  );

  it.effect("follows the room the host opens, and the next one", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* linkedTv;
      yield* displays.hostOpened(HOST, QUIZ_NIGHT.code);
      const first = yield* displays.pairing(tv.displayId, tv.token);
      expect(first).toEqual({ _tag: "Paired", roomCode: "QUIZ1", owner: { name: "Mikita" } });
      yield* displays.authorize("QUIZ1", tv.displayId, tv.token);
      yield* displays.hostOpened(HOST, BOARD.code);
      const next = yield* displays.pairing(tv.displayId, tv.token);
      expect(next).toMatchObject({ _tag: "Paired", roomCode: "BRD22" });
      yield* displays.authorize("BRD22", tv.displayId, tv.token);
      const old = yield* Effect.flip(displays.authorize("QUIZ1", tv.displayId, tv.token));
      expect(old).toMatchObject({ reason: "NotPaired" });
    }).pipe(Effect.provide(service())),
  );

  it.effect("ignores a room the host opened that is not theirs", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* linkedTv;
      yield* displays.hostOpened(HOST, "GUEST9");
      expect(yield* displays.pairing(tv.displayId, tv.token)).toMatchObject({ _tag: "Linked" });
    }).pipe(Effect.provide(service())),
  );

  it.effect("lets the TV choose one of its host's rooms, and only theirs", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* linkedTv;
      const chosen = yield* displays.chooseRoom(tv.displayId, tv.token, BOARD.code);
      expect(chosen).toMatchObject({ _tag: "Paired", roomCode: "BRD22" });
      expect(yield* displays.pairing(tv.displayId, tv.token)).toMatchObject({
        roomCode: "BRD22",
      });
      const foreign = yield* Effect.flip(displays.chooseRoom(tv.displayId, tv.token, "OTHER"));
      expect(foreign).toMatchObject({ reason: "NotYourRoom" });
    }).pipe(Effect.provide(service())),
  );

  it.effect("steps a linked TV back from its room to the host's list", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* linkedTv;
      yield* displays.chooseRoom(tv.displayId, tv.token, BOARD.code);
      const left = yield* displays.leaveRoom(tv.displayId, tv.token);
      expect(left).toMatchObject({ _tag: "Linked" });
      expect(yield* displays.pairing(tv.displayId, tv.token)).toMatchObject({ _tag: "Linked" });
    }).pipe(Effect.provide(service())),
  );

  it.effect("keeps a TV that was never linked from leaving a room it never had", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* displays.register();
      const refused = yield* Effect.flip(displays.leaveRoom(tv.displayId, tv.token));
      expect(refused).toMatchObject({ reason: "NotLinked" });
    }).pipe(Effect.provide(service())),
  );

  it.effect("keeps a TV that was never linked out of the host's rooms", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* displays.register();
      const refused = yield* Effect.flip(displays.chooseRoom(tv.displayId, tv.token, "QUIZ1"));
      expect(refused).toMatchObject({ reason: "NotLinked" });
    }).pipe(Effect.provide(service())),
  );

  it.effect("keeps a linked TV waiting past its pairing code's expiry", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* linkedTv;
      yield* TestClock.adjust(PAIRING_CODE_TTL_MS * 3);
      yield* displays.register();
      expect(yield* displays.pairing(tv.displayId, tv.token)).toMatchObject({ _tag: "Linked" });
    }).pipe(Effect.provide(service())),
  );

  it.effect("ends the link when the TV signs out", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* linkedTv;
      yield* displays.signOut(tv.displayId, tv.token);
      expect(yield* displays.pairing(tv.displayId, tv.token)).toEqual({ _tag: "Revoked" });
      expect(yield* displays.linked(HOST)).toEqual([]);
    }).pipe(Effect.provide(service())),
  );

  it.effect("ends the link from the web, for the TV's own host only", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* linkedTv;
      yield* displays.hostOpened(HOST, QUIZ_NIGHT.code);
      yield* displays.pairing(tv.displayId, tv.token);
      const stranger = yield* Effect.flip(displays.unlink("someone-else", tv.displayId));
      expect(stranger._tag).toBe("DisplayNotFoundError");
      const room = yield* displays.unlink(HOST, tv.displayId);
      expect(room).toEqual(Option.some("QUIZ1"));
      expect(yield* displays.pairing(tv.displayId, tv.token)).toEqual({ _tag: "Revoked" });
    }).pipe(Effect.provide(service())),
  );
});
