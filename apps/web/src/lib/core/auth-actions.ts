import { Effect, Option, Schema } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";
import { Atom } from "effect/reactivity";
import { httpTransportAtom, sessionConfigAtom, type Credentials } from "@partyround/client-session";

export class AuthFailed extends Schema.TaggedError<AuthFailed>()("AuthFailed", {
  message: Schema.String,
}) {}

const AuthResponse = Schema.Struct({
  user: Schema.Struct({ id: Schema.String }),
  token: Schema.optional(Schema.String),
});

const AuthFailure = Schema.Struct({ message: Schema.String });

const FALLBACK_MESSAGE = "Authentication failed";

const authRuntime = Atom.runtime((get) => get(httpTransportAtom));

const failureMessage = (body: unknown) =>
  Option.match(Schema.decodeUnknownOption(AuthFailure)(body), {
    onNone: () => FALLBACK_MESSAGE,
    onSome: (failure) => failure.message,
  });

const postAuth = Effect.fn("postAuth")(
  function* (url: string, body: unknown) {
    const client = yield* HttpClient.HttpClient;
    const request = HttpClientRequest.post(url).pipe(HttpClientRequest.bodyJsonUnsafe(body));
    const response = yield* client.execute(request);
    const json = yield* response.json.pipe(Effect.orElseSucceed(() => null));
    if (response.status >= 400) return yield* new AuthFailed({ message: failureMessage(json) });
    return json;
  },
  Effect.catchTag("HttpClientError", (error) =>
    Effect.fail(new AuthFailed({ message: error.message })),
  ),
);

const toCredentials = (body: unknown) =>
  Schema.decodeUnknownEffect(AuthResponse)(body).pipe(
    Effect.map((response): Credentials => ({
      userId: response.user.id,
      token: response.token ?? null,
    })),
    Effect.mapError(() => new AuthFailed({ message: FALLBACK_MESSAGE })),
  );

const authUrl = (get: Atom.FnContext, path: string) => `${get(sessionConfigAtom).apiUrl}${path}`;

export const signInAtom = authRuntime.fn(
  (input: { readonly email: string; readonly password: string }, get) =>
    postAuth(authUrl(get, "/auth/sign-in/email"), input).pipe(Effect.flatMap(toCredentials)),
);

export const signUpAtom = authRuntime.fn(
  (input: { readonly name: string; readonly email: string; readonly password: string }, get) =>
    postAuth(authUrl(get, "/auth/sign-up/email"), input).pipe(Effect.flatMap(toCredentials)),
);

export const signOutAtom = authRuntime.fn((_: void, get) =>
  postAuth(authUrl(get, "/auth/sign-out"), {}).pipe(Effect.asVoid),
);
