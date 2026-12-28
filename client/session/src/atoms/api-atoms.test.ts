import { describe, expect, it } from "vitest";
import { Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import { AsyncResult, AtomRegistry } from "effect/reactivity";
import type { Room } from "@partyround/schema";
import { httpTransportAtom } from "./api-client";
import { createdRoomAtom, roomViewAtom } from "./api-atoms";
import { sessionConfigAtom } from "./session-config";

const CODE = "ABC123";
const created = { code: CODE, name: "Friday", mode: "signal", createdBy: "ana" } as unknown as Room;

// A server that has not answered yet: the room's GET stays pending.
const pendingFetch: typeof fetch = () => new Promise(() => {});

const makeRegistry = () =>
  AtomRegistry.make({
    initialValues: [
      [
        httpTransportAtom,
        Layer.merge(FetchHttpClient.layer, Layer.succeed(FetchHttpClient.Fetch, pendingFetch)),
      ],
      [sessionConfigAtom, { apiUrl: "http://localhost/api" }],
    ],
  });

describe("roomViewAtom", () => {
  it("shows the room a create returned while its GET is still on the way", () => {
    const registry = makeRegistry();
    registry.set(createdRoomAtom(CODE), Option.some(created));

    const view = registry.get(roomViewAtom(CODE));

    expect(AsyncResult.isSuccess(view) && view.value).toBe(created);
  });

  it("waits for the server for a room this page did not create", () => {
    const registry = makeRegistry();

    const view = registry.get(roomViewAtom(CODE));

    expect(AsyncResult.isSuccess(view)).toBe(false);
  });
});
