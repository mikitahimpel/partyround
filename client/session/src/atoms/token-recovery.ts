import { Data, Effect, Option } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";
import { Atom, type AtomRegistry } from "effect/reactivity";
import { credentialsAtom } from "./session-config";

const UNAUTHORIZED = 401;

/** What became of stored credentials the API refused. */
export type CredentialsLapse = Data.TaggedEnum<{
  /** The token was stale but the cookie session answered, so the token was dropped. */
  TokenDropped: {};
  /** Neither the token nor the cookie is signed in any more: the host signs out. */
  SessionEnded: {};
}>;
export const CredentialsLapse = Data.taggedEnum<CredentialsLapse>();

/** The last lapse the API client found, for the host to act on (sign out, say why). */
export const credentialsLapseAtom = Atom.make<Option.Option<CredentialsLapse>>(Option.none()).pipe(
  Atom.keepAlive,
);

/**
 * Which stored tokens a cookie session can stand in for. The web keeps a bearer token beside
 * better-auth's session cookie, and the server reads the bearer first, so a stale token hides a
 * live cookie. A guest's or a TV's token has no cookie behind it. Unset, nothing is retried.
 */
export const cookieFallbackAtom = Atom.make<Option.Option<(token: string) => boolean>>(
  Option.none(),
).pipe(Atom.keepAlive);

/** How the API client signs a request with the stored token, read when the request is sent. */
export interface StoredToken {
  readonly current: () => string | null;
  /** Whether a cookie session can stand in for `token` when the API refuses it. */
  readonly coveredByCookie: (token: string) => boolean;
  readonly onLapse: (lapse: CredentialsLapse) => void;
}

const BEARER = /^Bearer (.+)$/i;

const bearerOf = (request: HttpClientRequest.HttpClientRequest) =>
  request.headers.authorization?.match(BEARER)?.[1];

/**
 * Sends the stored token as a bearer. When the API refuses a token the cookie can stand in for,
 * asks once more on the cookie alone and tells `onLapse` whether the cookie answered. The caller
 * gets the second answer either way.
 *
 * A client runs every request mapping before `transform` sees the request, so the retry is sent
 * through `client` as it is: wrap the bare transport, and add URL prefixes outside this.
 */
export const withStoredToken =
  (token: StoredToken) =>
  <E, R>(client: HttpClient.HttpClient.With<E, R>): HttpClient.HttpClient.With<E, R> => {
    const onCookie = (request: HttpClientRequest.HttpClientRequest) =>
      client
        .execute(HttpClientRequest.removeHeader(request, "authorization"))
        .pipe(
          Effect.tap((response) =>
            Effect.sync(() =>
              token.onLapse(
                response.status === UNAUTHORIZED
                  ? CredentialsLapse.SessionEnded()
                  : CredentialsLapse.TokenDropped(),
              ),
            ),
          ),
        );
    const canRetry = (request: HttpClientRequest.HttpClientRequest) => {
      const sent = bearerOf(request);
      return sent !== undefined && token.coveredByCookie(sent);
    };
    return client.pipe(
      HttpClient.transform((signed, request) =>
        Effect.flatMap(signed, (response) =>
          response.status === UNAUTHORIZED && canRetry(request)
            ? onCookie(request)
            : Effect.succeed(response),
        ),
      ),
      HttpClient.mapRequest((request) => {
        const stored = token.current();
        return stored === null ? request : HttpClientRequest.bearerToken(request, stored);
      }),
    );
  };

/**
 * Applies a lapse to the registry: the refused token is dropped either way, and the lapse is
 * left for the host. The account stays in the credentials even when its session ended: the host
 * signs out, since clearing it here would restart the calls still on their way.
 */
export const applyLapse = (registry: AtomRegistry.AtomRegistry) => (lapse: CredentialsLapse) => {
  const current = registry.get(credentialsAtom);
  registry.set(credentialsLapseAtom, Option.some(lapse));
  registry.set(
    credentialsAtom,
    Option.map(current, (credentials) => ({ ...credentials, token: null })),
  );
};
