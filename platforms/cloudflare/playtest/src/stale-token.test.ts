import { describe, expect, it } from "@effect/vitest";
import { Effect, Exit, Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import { AsyncResult, Atom, AtomRegistry } from "effect/reactivity";
import { inject } from "vitest";
import {
  ApiClient,
  cookieFallbackAtom,
  createRoomAtom,
  credentialsAtom,
  credentialsLapseAtom,
  CredentialsLapse,
  httpTransportAtom,
  sessionConfigAtom,
} from "@partyround/client-session";
import {
  archiveRoom,
  signInBrowser,
  signOutSession,
  signUpHost,
  type Account,
  type BrowserSession,
} from "./front-desk";
import { playtestLayer } from "./table";

const apiUrl = inject("apiUrl");
const layer = playtestLayer({ apiUrl, webOrigin: apiUrl });

/**
 * The web's own session atoms in a browser that holds `session`'s cookie: every request carries
 * it, as `credentials: "include"` does, and the stored token is `storedToken`.
 */
const browserWith = (host: Account, session: BrowserSession, storedToken: string) => {
  // Each request as "bearer 401" or "cookie 200": what it was signed with and what it got.
  const sent: Array<string> = [];
  const withCookie: typeof fetch = async (input, init) => {
    const headers = new Headers(init?.headers);
    headers.set("cookie", session.cookie);
    const response = await fetch(input, { ...init, headers });
    sent.push(`${headers.has("authorization") ? "bearer" : "cookie"} ${response.status}`);
    return response;
  };
  const transport = Layer.merge(
    FetchHttpClient.layer,
    Layer.succeed(FetchHttpClient.Fetch, withCookie),
  );
  const registry = AtomRegistry.make({
    initialValues: [
      [httpTransportAtom, transport],
      [sessionConfigAtom, { apiUrl }],
      [credentialsAtom, Option.some({ userId: host.userId, token: storedToken })],
      [cookieFallbackAtom, Option.some(() => true)],
    ],
  });
  return { registry, sent };
};

// What the web calls when a page lists its rooms, as a mutation so the test can wait on it.
const listRooms = ApiClient.mutation("rooms", "list");

/** Runs an API action as a page does and waits for its answer. */
const send = <A, E, W>(
  registry: AtomRegistry.AtomRegistry,
  atom: Atom.Writable<AsyncResult.AsyncResult<A, E>, W>,
  input: W,
) =>
  Effect.gen(function* () {
    const release = registry.mount(atom);
    registry.set(atom, input);
    const answer = AtomRegistry.getResult(registry, atom, { suspendOnWaiting: true });
    return yield* Effect.exit(answer).pipe(Effect.ensuring(Effect.sync(release)));
  });

describe("A stale token stored in the browser", () => {
  it.live("gives way to the cookie session, and signs out once that is gone too", () =>
    Effect.gen(function* () {
      const email = `playtest-${crypto.randomUUID()}@example.test`;
      const password = crypto.randomUUID();
      const host = yield* signUpHost("Hana", { email, password });

      // An old sign-in, signed out since: its token is well formed but revoked.
      const old = yield* signInBrowser(email, password);
      yield* signOutSession(old);
      const current = yield* signInBrowser(email, password);
      const { registry: browser, sent } = browserWith(host, current, old.token);

      // Creating a room is what failed: it now goes through on the cookie.
      const created = yield* send(browser, createRoomAtom, {
        payload: { name: "Stale token", mode: "quiz", settings: { maxPlayers: 4 } },
      });
      expect(sent).toEqual(["bearer 401", "cookie 200"]);
      expect(Exit.isSuccess(created)).toBe(true);
      expect(browser.get(credentialsAtom)).toEqual(
        Option.some({ userId: host.userId, token: null }),
      );
      expect(browser.get(credentialsLapseAtom)).toEqual(
        Option.some(CredentialsLapse.TokenDropped()),
      );
      if (Exit.isSuccess(created)) yield* archiveRoom(host, created.value.code);

      // The cookie's session ends as well: the browser is told to sign out.
      yield* signOutSession(current);
      browser.set(credentialsAtom, Option.some({ userId: host.userId, token: old.token }));
      sent.length = 0;
      const listed = yield* send(browser, listRooms, {});
      expect(sent).toEqual(["bearer 401", "cookie 401"]);
      expect(Exit.isFailure(listed)).toBe(true);
      // The token is gone; the web signs the account out when it reads the lapse.
      expect(browser.get(credentialsAtom)).toEqual(
        Option.some({ userId: host.userId, token: null }),
      );
      expect(browser.get(credentialsLapseAtom)).toEqual(
        Option.some(CredentialsLapse.SessionEnded()),
      );
    }).pipe(Effect.provide(layer)),
  );
});
