import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Stream } from "effect";
import { Atom, AtomRegistry } from "effect/reactivity";

import { DisplaySourceUnavailable } from "../display/display-errors.ts";
import { DisplayEvent } from "../display/display-event.ts";
import { DisplaySource } from "../display/display-source.ts";
import { displayRuntime, displayStateAtom } from "./display-atoms.ts";

const Events = DisplayEvent.cases;
const room = { joinCode: "KTZQ", joinUrl: "https://partyround.app/j/KTZQ", gameTitle: "Quiz" };

function registryWith(events: DisplaySource["Service"]["events"]) {
  const source = Layer.succeed(DisplaySource, { events, requestPairingCode: Effect.void });
  return AtomRegistry.make({ initialValues: [Atom.initialValue(displayRuntime.layer, source)] });
}

function screenOf(registry: AtomRegistry.AtomRegistry) {
  const release = registry.mount(displayStateAtom);
  const state = registry.get(displayStateAtom);
  release();
  return state;
}

describe("display atoms", () => {
  it("projects the source's events through the machine", () => {
    const events = Stream.make(
      Events.PairingOffered.make({ code: "A1", pairUrl: "u", expiresAt: 1 }),
      Events.Paired.make({ room, seats: [] }),
    );
    expect(screenOf(registryWith(events))._tag).toBe("Lobby");
  });

  it("shows Disconnected when the source fails", () => {
    const failure = new DisplaySourceUnavailable({ message: "socket closed" });
    expect(screenOf(registryWith(Stream.fail(failure)))._tag).toBe("Disconnected");
  });
});
