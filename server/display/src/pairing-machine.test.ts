import { Result } from "effect";
import { describe, expect, it } from "vitest";
import type { DisplayPairing } from "@partyround/protocol-display";
import { PairingInput, transitionPairing } from "./pairing-machine";

const EXPIRES_AT = 10_000;
const unpaired: DisplayPairing = { _tag: "Unpaired", code: "K7M2QX", expiresAt: EXPIRES_AT };
const paired: DisplayPairing = { _tag: "Paired", roomCode: "ROOM1" };
const expired: DisplayPairing = { _tag: "Expired" };
const revoked: DisplayPairing = { _tag: "Revoked" };

const claim = (now: number) => PairingInput.Claim({ roomCode: "ROOM1", now });

const rejectionOf = (state: DisplayPairing, input: PairingInput) => {
  const result = transitionPairing(state, input);
  return Result.isFailure(result) ? result.failure.reason : "Accepted";
};

describe("pairing machine", () => {
  it("pairs an open code with the room that claims it", () => {
    expect(transitionPairing(unpaired, claim(EXPIRES_AT - 1))).toEqual(Result.succeed(paired));
  });

  it("refuses a code once it has expired", () => {
    expect(rejectionOf(unpaired, claim(EXPIRES_AT))).toBe("CodeExpired");
    expect(rejectionOf(expired, claim(0))).toBe("CodeExpired");
  });

  it("uses a code once", () => {
    expect(rejectionOf(paired, claim(0))).toBe("AlreadyPaired");
    expect(rejectionOf(revoked, claim(0))).toBe("Revoked");
  });

  it("expires an open code when the clock passes its deadline", () => {
    const early = transitionPairing(unpaired, PairingInput.Tick({ now: EXPIRES_AT - 1 }));
    const late = transitionPairing(unpaired, PairingInput.Tick({ now: EXPIRES_AT }));
    expect(early).toEqual(Result.succeed(unpaired));
    expect(late).toEqual(Result.succeed(expired));
  });

  it("revokes a paired display, and revoking again changes nothing", () => {
    const once = Result.getOrThrow(transitionPairing(paired, PairingInput.Revoke()));
    expect(once).toEqual(revoked);
    expect(transitionPairing(once, PairingInput.Revoke())).toEqual(Result.succeed(revoked));
  });

  it("cannot revoke a display that never paired", () => {
    expect(rejectionOf(unpaired, PairingInput.Revoke())).toBe("NotPaired");
    expect(rejectionOf(expired, PairingInput.Revoke())).toBe("NotPaired");
  });

  it("keeps paired, expired and revoked displays as they are on a tick", () => {
    for (const state of [paired, expired, revoked]) {
      expect(transitionPairing(state, PairingInput.Tick({ now: 0 }))).toEqual(
        Result.succeed(state),
      );
    }
  });
});
