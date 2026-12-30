import { describe, expect, it } from "@effect/vitest";
import { PairingState } from "@partyround/client-session";

import { SelfPairStep, selfPairStep } from "./self-pair.ts";

const display = { displayId: "d-1", token: "s3cret" };
const owner = { name: "Ana" };
const paired = (roomCode: string) => PairingState.Paired({ display, roomCode });
const linkedTo = (roomCode: string) => PairingState.Paired({ display, roomCode, owner });
const unpaired = PairingState.Unpaired({ display, code: "K7Q2", expiresAt: 1 });

describe("self pairing", () => {
  it("settles a fresh code once", () => {
    expect(selfPairStep(unpaired, "ABC123", null)).toEqual(
      SelfPairStep.Settle({ key: "K7Q2", pairing: unpaired }),
    );
    expect(selfPairStep(unpaired, "ABC123", "K7Q2")).toEqual(SelfPairStep.Wait());
  });

  it("is done once the display shows the host's room, whatever the code's case", () => {
    expect(selfPairStep(paired("ABC123"), "abc123", null)).toEqual(SelfPairStep.Done());
  });

  it("drops a code pairing with another room kept from an earlier visit", () => {
    expect(selfPairStep(paired("OLD999"), "ABC123", null)).toEqual(SelfPairStep.Forget());
  });

  it("reuses a linked display for this room instead of replacing it", () => {
    const other = linkedTo("OLD999");
    expect(selfPairStep(other, "ABC123", null)).toEqual(
      SelfPairStep.Settle({ key: "d-1", pairing: other }),
    );
    expect(selfPairStep(other, "ABC123", "d-1")).toEqual(SelfPairStep.Wait());
    const idle = PairingState.Linked({ display, owner, rooms: [] });
    expect(selfPairStep(idle, "ABC123", null)).toEqual(
      SelfPairStep.Settle({ key: "d-1", pairing: idle }),
    );
  });

  it("waits while the display registers", () => {
    expect(selfPairStep(PairingState.Registering(), "ABC123", null)).toEqual(SelfPairStep.Wait());
  });
});
