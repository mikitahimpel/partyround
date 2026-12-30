import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { memoryDisplayService } from "./testing/display-fakes";
import { DisplayService } from "./display-service";

const HOST = "host-1";
const STRANGER = "host-2";
const QUIZ_NIGHT = { code: "QUIZ1", name: "Quiz night", mode: "quiz" } as const;
const BOARD_NIGHT = { code: "BRD22", name: "Board night", mode: "board" } as const;
const THEIR_ROOM = { code: "THEM1", name: "Their room", mode: "quiz" } as const;
// The scripted secrets hand out these codes in turn: a pairing code, then a link code.
const PAIRING_CODE = "K7M2QX";
const LINK_CODE = "P4RT9Z";

const service = () =>
  memoryDisplayService([PAIRING_CODE, LINK_CODE], {
    [HOST]: { name: "Mikita", rooms: [QUIZ_NIGHT, BOARD_NIGHT] },
    [STRANGER]: { name: "Ola", rooms: [THEIR_ROOM] },
  });

// A TV linked to `owner`, showing the room they opened last.
const linkedTvShowing = (owner: string, roomCode: string) =>
  Effect.gen(function* () {
    const displays = yield* DisplayService;
    const tv = yield* displays.register();
    const { code } = yield* displays.startLink(tv.displayId, tv.token);
    yield* displays.confirmLink(owner, code);
    yield* displays.hostOpened(owner, roomCode);
    yield* displays.pairing(tv.displayId, tv.token);
    return tv;
  });

const refusal = (displayId: string, token: string, roomCode: string) =>
  Effect.gen(function* () {
    const displays = yield* DisplayService;
    return yield* Effect.flip(displays.hostOf(displayId, token, roomCode));
  });

describe("DisplayService.hostOf: who may steer a room from a TV", () => {
  it.effect("lets a TV linked to the room owner steer the room it shows", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* linkedTvShowing(HOST, QUIZ_NIGHT.code);
      expect(yield* displays.hostOf(tv.displayId, tv.token, QUIZ_NIGHT.code)).toBe(HOST);
    }).pipe(Effect.provide(service())),
  );

  it.effect("refuses a guest TV paired with a code", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* displays.register();
      yield* displays.pair(QUIZ_NIGHT.code, PAIRING_CODE);
      yield* displays.authorize(QUIZ_NIGHT.code, tv.displayId, tv.token);
      const refused = yield* refusal(tv.displayId, tv.token, QUIZ_NIGHT.code);
      expect(refused).toMatchObject({ _tag: "DisplayNotHostError", reason: "NotLinked" });
    }).pipe(Effect.provide(service())),
  );

  it.effect("refuses a TV linked to another account, even for its own owner's room code", () =>
    Effect.gen(function* () {
      const tv = yield* linkedTvShowing(STRANGER, THEIR_ROOM.code);
      const refused = yield* refusal(tv.displayId, tv.token, QUIZ_NIGHT.code);
      expect(refused._tag).toBe("DisplayNotHostError");
    }).pipe(Effect.provide(service())),
  );

  it.effect("refuses a room the TV is not showing", () =>
    Effect.gen(function* () {
      const tv = yield* linkedTvShowing(HOST, QUIZ_NIGHT.code);
      const refused = yield* refusal(tv.displayId, tv.token, BOARD_NIGHT.code);
      expect(refused).toMatchObject({ reason: "OtherRoom" });
    }).pipe(Effect.provide(service())),
  );

  it.effect("refuses a wrong token and a TV that signed out", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* linkedTvShowing(HOST, QUIZ_NIGHT.code);
      const forged = yield* refusal(tv.displayId, "not-the-token", QUIZ_NIGHT.code);
      expect(forged._tag).toBe("DisplayNotHostError");
      yield* displays.signOut(tv.displayId, tv.token);
      const signedOut = yield* refusal(tv.displayId, tv.token, QUIZ_NIGHT.code);
      expect(signedOut._tag).toBe("DisplayNotHostError");
    }).pipe(Effect.provide(service())),
  );
});
