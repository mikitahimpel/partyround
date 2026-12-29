import { describe, expect, it } from "vitest";
import { Effect, Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import { AsyncResult, AtomRegistry } from "effect/reactivity";
import { httpTransportAtom } from "./api-client";
import { linkedDisplaysAtom } from "./display-host-atoms";
import { credentialsAtom, sessionConfigAtom } from "./session-config";

type LinkedDisplay = { displayId: string; linkedAt: number; roomCode: string | null };

const LINKED_AT = Date.UTC(2026, 11, 28);
const tv = (displayId: string): LinkedDisplay => ({
  displayId,
  linkedAt: LINKED_AT,
  roomCode: null,
});

/** A server whose answers the test releases one at a time. */
const makeServer = () => {
  const pending: Array<(body: unknown) => void> = [];
  const fetch: typeof globalThis.fetch = () =>
    new Promise((resolve) => pending.push((body) => resolve(Response.json(body))));
  const answer = async (body: unknown) => {
    await waitUntil(() => pending.length > 0);
    pending.shift()!(body);
  };
  return { fetch, answer, requests: () => pending.length };
};

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const waitUntil = async (ready: () => boolean) => {
  for (let attempt = 0; attempt < 50 && !ready(); attempt += 1) await flush();
  expect(ready()).toBe(true);
};

const makeRegistry = (fetch: typeof globalThis.fetch, userId = "ana") =>
  AtomRegistry.make({
    initialValues: [
      [
        httpTransportAtom,
        Layer.merge(FetchHttpClient.layer, Layer.succeed(FetchHttpClient.Fetch, fetch)),
      ],
      [sessionConfigAtom, { apiUrl: "http://localhost/api" }],
      [credentialsAtom, Option.some({ userId, token: `${userId}-token` })],
    ],
  });

const settled = (registry: AtomRegistry.AtomRegistry) =>
  Effect.runPromise(
    AtomRegistry.getResult(registry, linkedDisplaysAtom, { suspendOnWaiting: true }),
  );

// A page reads an atom for as long as it is mounted; leaving it unmounts.
const visit = (registry: AtomRegistry.AtomRegistry) =>
  registry.subscribe(linkedDisplaysAtom, () => {});

describe("kept queries", () => {
  it("show a page's answer at once when the user comes back to it", async () => {
    const server = makeServer();
    const registry = makeRegistry(server.fetch);
    const leave = visit(registry);
    await server.answer([tv("d-1")]);
    await settled(registry);
    leave();
    await flush();

    visit(registry);
    const returned = registry.get(linkedDisplaysAtom);

    expect(AsyncResult.isSuccess(returned) && returned.value).toEqual([tv("d-1")]);
  });

  it("keep the old answer on screen while they ask the server again", async () => {
    const server = makeServer();
    const registry = makeRegistry(server.fetch);
    const leave = visit(registry);
    await server.answer([tv("d-1")]);
    await settled(registry);
    leave();
    await flush();

    visit(registry);
    await waitUntil(() => registry.get(linkedDisplaysAtom).waiting);
    const refreshing = registry.get(linkedDisplaysAtom);
    expect(AsyncResult.isSuccess(refreshing) && refreshing.value).toEqual([tv("d-1")]);

    await server.answer([tv("d-1"), tv("d-2")]);
    const refreshed = await settled(registry);
    expect(refreshed).toEqual([tv("d-1"), tv("d-2")]);
  });

  it("never show one account's answer to the next account on the same device", async () => {
    const server = makeServer();
    const registry = makeRegistry(server.fetch, "ana");
    const leave = visit(registry);
    await server.answer([tv("ana-tv")]);
    await settled(registry);
    leave();
    await flush();

    registry.set(credentialsAtom, Option.some({ userId: "ben", token: "ben-token" }));
    visit(registry);
    expect(AsyncResult.isInitial(registry.get(linkedDisplaysAtom))).toBe(true);

    await server.answer([tv("ben-tv")]);
    expect(await settled(registry)).toEqual([tv("ben-tv")]);
  });

  it("keep the answer when a renewed token signs in the same account", async () => {
    const server = makeServer();
    const registry = makeRegistry(server.fetch, "ana");
    visit(registry);
    await server.answer([tv("ana-tv")]);
    await settled(registry);

    registry.set(credentialsAtom, Option.some({ userId: "ana", token: "renewed-token" }));
    const renewed = registry.get(linkedDisplaysAtom);

    expect(AsyncResult.isSuccess(renewed) && renewed.value).toEqual([tv("ana-tv")]);
  });
});
