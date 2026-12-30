import { describe, expect, it } from "@effect/vitest";
import { PairingState } from "@partyround/client-session";

import { SelfPairStep, selfPairStep } from "./self-pair.ts";

const display = { displayId: "d-1", token: "s3cret" };
const paired = (roomCode: string) => PairingState.Paired({ display, roomCode });
const unpaired = PairingState.Unpaired({ display, code: "K7Q2", expiresAt: 1 });

describe("self pairing", () => {
  it("offers a fresh code once", () => {
    expect(selfPairStep(unpaired, "ABC123", null)).toEqual(SelfPairStep.Offer({ code: "K7Q2" }));
    expect(selfPairStep(unpaired, "ABC123", "K7Q2")).toEqual(SelfPairStep.Wait());
  });

  it("is done once the display shows the host's room, whatever the code's case", () => {
    expect(selfPairStep(paired("ABC123"), "abc123", null)).toEqual(SelfPairStep.Done());
  });

  it("drops a pairing with another room kept from an earlier visit", () => {
    expect(selfPairStep(paired("OLD999"), "ABC123", null)).toEqual(SelfPairStep.Forget());
  });

  it("waits while the display registers", () => {
    expect(selfPairStep(PairingState.Registering(), "ABC123", null)).toEqual(SelfPairStep.Wait());
  });
});
