import { describe, expect, it } from "vitest";
import { Option } from "effect";
import { displayOf, initialPairing, transitionPairing } from "./pairing-machine";
import { PairingInput, PairingState, type PairingInput as Input } from "./pairing-state";

const display = { displayId: "d-1", token: "secret" };
const older = { displayId: "d-0", token: "old" };
const registration = {
  ...display,
  pairing: { _tag: "Unpaired", code: "ABC234", expiresAt: 600 } as const,
};
const registered = PairingInput.Registered({ registration });
const paired = PairingInput.Polled({ display, pairing: { _tag: "Paired", roomCode: "ROOM" } });

const run = (inputs: ReadonlyArray<Input>, from: PairingState = initialPairing) =>
  inputs.reduce(transitionPairing, from);

describe("display pairing machine", () => {
  it("shows the code it registered, then the room it was paired to", () => {
    expect(run([registered])).toEqual(
      PairingState.Unpaired({ display, code: "ABC234", expiresAt: 600 }),
    );
    expect(run([registered, paired])).toEqual(PairingState.Paired({ display, roomCode: "ROOM" }));
  });

  it("keeps the credentials of a display linked to a host, with the host's rooms", () => {
    const owner = { name: "Mikita" };
    const rooms = [{ code: "QUIZ1", name: "Quiz night", mode: "quiz" }] as const;
    const linked = PairingInput.Polled({ display, pairing: { _tag: "Linked", owner, rooms } });
    const state = run([registered, linked]);
    expect(state).toEqual(PairingState.Linked({ display, owner, rooms }));
    expect(displayOf(state)).toEqual(Option.some(display));
  });

  it("resumes stored credentials until the server answers for them", () => {
    const resumed = run([PairingInput.Resume({ display })]);
    expect(resumed).toEqual(PairingState.Checking({ display }));
    expect(run([paired], resumed)._tag).toBe("Paired");
  });

  it("follows the server into Expired and Revoked, then registers again on Renew", () => {
    const expired = PairingInput.Polled({ display, pairing: { _tag: "Expired" } });
    const revoked = PairingInput.Polled({ display, pairing: { _tag: "Revoked" } });
    expect(run([registered, expired])).toEqual(PairingState.Expired());
    expect(run([registered, paired, revoked])).toEqual(PairingState.Revoked());
    expect(run([registered, revoked, PairingInput.Renew()])).toEqual(PairingState.Registering());
  });

  it("ignores a late answer about an older registration", () => {
    const stale = PairingInput.Polled({
      display: older,
      pairing: { _tag: "Paired", roomCode: "ELSEWHERE" },
    });
    const showing = run([registered]);
    expect(run([stale], showing)).toBe(showing);
    expect(run([stale])).toBe(initialPairing);
  });

  it("names the credentials worth keeping only while the server knows them", () => {
    expect(displayOf(run([registered, paired]))).toEqual(Option.some(display));
    expect(displayOf(run([registered, PairingInput.Renew()]))).toEqual(Option.none());
  });
});
