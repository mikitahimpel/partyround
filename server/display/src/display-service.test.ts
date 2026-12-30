import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { memoryDisplayService } from "./testing/display-fakes";
import { DisplayService, PAIRING_CODE_TTL_MS } from "./display-service";

const ROOM = "ROOM1";

const HOST = "host-1";
const QUIZ_NIGHT = { code: "QUIZ1", name: "Quiz night", mode: "quiz" } as const;
const BOARD = { code: "BRD22", name: "Board night", mode: "board" } as const;
const hosts = { [HOST]: { name: "Mikita", rooms: [QUIZ_NIGHT, BOARD] } };

const serviceWith = (codes: ReadonlyArray<string>) => memoryDisplayService(codes, hosts);

const service = () => serviceWith(["K7M2QX", "P4RT9Z"]);

describe("DisplayService", () => {
  it.effect("registers a display with a short-lived code", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const registration = yield* displays.register();
      expect(registration.pairing).toEqual({
        _tag: "Unpaired",
        code: "K7M2QX",
        expiresAt: PAIRING_CODE_TTL_MS,
      });
      const pairing = yield* displays.pairing(registration.displayId, registration.token);
      expect(pairing).toEqual(registration.pairing);
    }).pipe(Effect.provide(service())),
  );

  it.effect("pairs a display once, and only to the room that claimed it", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const { displayId, token } = yield* displays.register();
      yield* displays.pair(ROOM, "K7M2QX");
      expect(yield* displays.pairing(displayId, token)).toEqual({ _tag: "Paired", roomCode: ROOM });
      const reused = yield* Effect.flip(displays.pair("OTHER", "K7M2QX"));
      expect(reused._tag).toBe("PairingCodeNotFoundError");
      yield* displays.authorize(ROOM, displayId, token);
      const elsewhere = yield* Effect.flip(displays.authorize("OTHER", displayId, token));
      expect(elsewhere).toMatchObject({ _tag: "PairingRejected", reason: "NotPaired" });
    }).pipe(Effect.provide(service())),
  );

  it.effect("expires a code nobody claimed in time", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const { displayId, token } = yield* displays.register();
      yield* TestClock.adjust(PAIRING_CODE_TTL_MS);
      const late = yield* Effect.flip(displays.pair(ROOM, "K7M2QX"));
      expect(late).toMatchObject({ _tag: "PairingRejected", reason: "CodeExpired" });
      expect(yield* displays.pairing(displayId, token)).toEqual({ _tag: "Expired" });
    }).pipe(Effect.provide(service())),
  );

  it.effect("frees an expired code for the next display", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      yield* displays.register();
      yield* TestClock.adjust(PAIRING_CODE_TTL_MS);
      const next = yield* displays.register();
      expect(next.pairing.code).toBe("K7M2QX");
    }).pipe(Effect.provide(serviceWith(["K7M2QX"]))),
  );

  it.effect("draws another code when one is still open", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      yield* displays.register();
      const second = yield* displays.register();
      expect(second.pairing.code).toBe("P4RT9Z");
    }).pipe(Effect.provide(service())),
  );

  it.effect("refuses a wrong token as if the display did not exist", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const { displayId } = yield* displays.register();
      const error = yield* Effect.flip(displays.pairing(displayId, "guessed"));
      expect(error._tag).toBe("DisplayNotFoundError");
    }).pipe(Effect.provide(service())),
  );

  it.effect("revokes a paired display for good", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const { displayId, token } = yield* displays.register();
      yield* displays.pair(ROOM, "K7M2QX");
      expect(yield* displays.list(ROOM)).toEqual([{ displayId, pairedAt: 0 }]);
      yield* displays.revoke(ROOM, displayId);
      yield* displays.revoke(ROOM, displayId);
      expect(yield* displays.list(ROOM)).toEqual([]);
      expect(yield* displays.pairing(displayId, token)).toEqual({ _tag: "Revoked" });
      const refused = yield* Effect.flip(displays.authorize(ROOM, displayId, token));
      expect(refused._tag).toBe("PairingRejected");
    }).pipe(Effect.provide(service())),
  );

  it.effect("does not let one room revoke another room's display", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const { displayId } = yield* displays.register();
      yield* displays.pair(ROOM, "K7M2QX");
      const error = yield* Effect.flip(displays.revoke("OTHER", displayId));
      expect(error._tag).toBe("DisplayNotFoundError");
    }).pipe(Effect.provide(service())),
  );
});
