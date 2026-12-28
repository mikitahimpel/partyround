import { describe, expect, it } from "@effect/vitest";
import { Option } from "effect";
import { PairingState } from "@partyround/client-session";

import {
  forgetStoredDisplay,
  keepDisplay,
  readStoredDisplay,
  type KeyValueStore,
} from "./display-storage.ts";

const memoryStore = () => {
  const values = new Map<string, string>();
  const writes: Array<string> = [];
  const store: KeyValueStore = {
    read: (key) => values.get(key),
    write: (key, value) => {
      writes.push(value);
      values.set(key, value);
    },
  };
  return { store, writes };
};

const display = { displayId: "d-1", token: "s3cret" };

describe("display storage", () => {
  it("reads back what it kept, once per change", () => {
    const { store, writes } = memoryStore();
    keepDisplay(store, PairingState.Unpaired({ display, code: "K7Q2", expiresAt: 1 }));
    keepDisplay(store, PairingState.Paired({ display, roomCode: "ABCD" }));
    expect(readStoredDisplay(store)).toEqual(Option.some(display));
    expect(writes).toHaveLength(1);
  });

  it("keeps nothing while registering and ignores what it cannot decode", () => {
    const { store, writes } = memoryStore();
    keepDisplay(store, PairingState.Registering());
    expect(writes).toEqual([]);
    store.write("partyround.display", "{not json");
    expect(readStoredDisplay(store)).toEqual(Option.none());
  });

  it("forgets the display so the next start pairs afresh", () => {
    const { store } = memoryStore();
    keepDisplay(store, PairingState.Paired({ display, roomCode: "ABCD" }));
    forgetStoredDisplay(store);
    expect(readStoredDisplay(store)).toEqual(Option.none());
  });
});
