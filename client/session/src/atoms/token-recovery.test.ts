import { describe, expect, it } from "vitest";
import { Effect, Exit, Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import { AtomRegistry } from "effect/reactivity";
import { ApiClient, httpTransportAtom } from "./api-client";
import { credentialsAtom, sessionConfigAtom } from "./session-config";
import { CredentialsLapse, cookieFallbackAtom, credentialsLapseAtom } from "./token-recovery";

const STALE = "stale-session-token";
const GUEST = "prg.guest-token";
const ROOMS_URL = "http://party.test/api/rooms";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const refused = () => json(401, { _tag: "Unauthorized", message: "Not authenticated" });

/** A server that refuses the stale bearer and answers the cookie as `cookieIsLive` says. */
const server = (cookieIsLive: boolean) => {
  const seen: Array<string | null> = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    const headers = new Headers(input instanceof Request ? input.headers : init?.headers);
    const authorization = headers.get("authorization");
    seen.push(authorization);
    if (url !== ROOMS_URL) return json(404, { _tag: "NotFound", message: url });
    if (authorization !== null) return refused();
    return cookieIsLive ? json(200, []) : refused();
  };
  return { fetch, seen };
};

const setup = (fetch: typeof globalThis.fetch, token: string, withFallback = true) =>
  AtomRegistry.make({
    initialValues: [
      [
        httpTransportAtom,
        Layer.merge(FetchHttpClient.layer, Layer.succeed(FetchHttpClient.Fetch, fetch)),
      ],
      [sessionConfigAtom, { apiUrl: "http://party.test/api" }],
      [credentialsAtom, Option.some({ userId: "ana", token })],
      [
        cookieFallbackAtom,
        withFallback ? Option.some((stored: string) => !stored.startsWith("prg.")) : Option.none(),
      ],
    ],
  });

const listRooms = ApiClient.mutation("rooms", "list");

const run = (registry: AtomRegistry.AtomRegistry) => {
  const release = registry.mount(listRooms);
  registry.set(listRooms, {});
  return Effect.runPromiseExit(
    AtomRegistry.getResult(registry, listRooms, { suspendOnWaiting: true }),
  ).finally(release);
};

describe("a stored token the API refuses", () => {
  it("is dropped when the cookie session answers, and the call goes through", async () => {
    const { fetch, seen } = server(true);
    const registry = setup(fetch, STALE);

    const exit = await run(registry);
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(Exit.isSuccess(exit)).toBe(true);
    expect(seen).toEqual([`Bearer ${STALE}`, null]);
    expect(registry.get(credentialsAtom)).toEqual(Option.some({ userId: "ana", token: null }));
    expect(registry.get(credentialsLapseAtom)).toEqual(
      Option.some(CredentialsLapse.TokenDropped()),
    );
  });

  it("ends the session when the cookie is refused too", async () => {
    const { fetch, seen } = server(false);
    const registry = setup(fetch, STALE);

    const exit = await run(registry);
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(Exit.isFailure(exit)).toBe(true);
    expect(seen).toEqual([`Bearer ${STALE}`, null]);
    expect(registry.get(credentialsAtom)).toEqual(Option.some({ userId: "ana", token: null }));
    expect(registry.get(credentialsLapseAtom)).toEqual(
      Option.some(CredentialsLapse.SessionEnded()),
    );
  });

  it("is sent once and kept when no cookie can stand in for it", async () => {
    const guest = server(true);
    const guestRegistry = setup(guest.fetch, GUEST);
    const tv = server(true);
    const tvRegistry = setup(tv.fetch, STALE, false);

    await run(guestRegistry);
    await run(tvRegistry);

    expect(guest.seen).toEqual([`Bearer ${GUEST}`]);
    expect(tv.seen).toEqual([`Bearer ${STALE}`]);
    expect(guestRegistry.get(credentialsLapseAtom)).toEqual(Option.none());
    expect(tvRegistry.get(credentialsAtom)).toEqual(Option.some({ userId: "ana", token: STALE }));
  });
});
