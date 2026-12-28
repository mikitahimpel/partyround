import { Data, Effect, Option, Schema } from "effect";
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

// better-auth answers a sign-in that carries an OAuth authorization request with where to go
// next (the consent page or the client's redirect URI) instead of the session.
const AuthorizationRedirect = Schema.Struct({ redirect: Schema.Literal(true), url: Schema.String });

/** What a sign-in or sign-up leads to: a session here, or back into an OAuth authorization. */
export type AuthOutcome = Data.TaggedEnum<{
  SignedIn: { readonly credentials: Credentials };
  ContinueAuthorization: { readonly credentials: Credentials; readonly url: string };
}>;
export const AuthOutcome = Data.taggedEnum<AuthOutcome>();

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

const SessionResponse = Schema.Struct({
  user: Schema.Struct({ id: Schema.String }),
  session: Schema.Struct({ token: Schema.String }),
});

const authUrl = (get: Atom.FnContext, path: string) => `${get(sessionConfigAtom).apiUrl}${path}`;

// The redirect answer carries no user, so the new session is read before leaving the page.
const sessionCredentials = Effect.fn("sessionCredentials")(
  function* (get: Atom.FnContext) {
    const client = yield* HttpClient.HttpClient;
    const response = yield* client.get(authUrl(get, "/auth/get-session"));
    const json = yield* response.json;
    const session = yield* Schema.decodeUnknownEffect(SessionResponse)(json);
    return { userId: session.user.id, token: session.session.token } satisfies Credentials;
  },
  Effect.mapError(() => new AuthFailed({ message: FALLBACK_MESSAGE })),
);

const toOutcome = (
  body: unknown,
  get: Atom.FnContext,
): Effect.Effect<AuthOutcome, AuthFailed, HttpClient.HttpClient> =>
  Option.match(Schema.decodeUnknownOption(AuthorizationRedirect)(body), {
    onSome: ({ url }) =>
      Effect.map(sessionCredentials(get), (credentials) =>
        AuthOutcome.ContinueAuthorization({ credentials, url }),
      ),
    onNone: () =>
      Effect.map(toCredentials(body), (credentials) => AuthOutcome.SignedIn({ credentials })),
  });

/** The signed OAuth query of the page that started an authorization, when there is one. */
type AuthorizationInput = { readonly oauthQuery?: string | undefined };

const withAuthorization = <A extends AuthorizationInput>({ oauthQuery, ...fields }: A) =>
  oauthQuery === undefined ? fields : { ...fields, oauth_query: oauthQuery };

type SignInInput = AuthorizationInput & { readonly email: string; readonly password: string };

type SignUpInput = SignInInput & { readonly name: string };

export const signInAtom = authRuntime.fn((input: SignInInput, get) =>
  postAuth(authUrl(get, "/auth/sign-in/email"), withAuthorization(input)).pipe(
    Effect.flatMap((body) => toOutcome(body, get)),
  ),
);

export const signUpAtom = authRuntime.fn((input: SignUpInput, get) =>
  postAuth(authUrl(get, "/auth/sign-up/email"), withAuthorization(input)).pipe(
    Effect.flatMap((body) => toOutcome(body, get)),
  ),
);

const SocialRedirect = Schema.Struct({ url: Schema.String });

type GoogleSignInInput = AuthorizationInput & {
  /** Where Google sends the browser back once the session exists. */
  readonly callbackURL: string;
  /** Where it goes when the user cancels or Google refuses. */
  readonly errorCallbackURL: string;
};

/**
 * Starts sign-in with Google and answers with Google's consent URL, which the page then opens.
 * With an OAuth query, better-auth resumes that authorization after Google instead.
 */
export const googleSignInAtom = authRuntime.fn((input: GoogleSignInInput, get) =>
  postAuth(authUrl(get, "/auth/sign-in/social"), {
    provider: "google",
    ...withAuthorization(input),
  }).pipe(
    Effect.flatMap((body) => Schema.decodeUnknownEffect(SocialRedirect)(body)),
    Effect.map(({ url }) => url),
    Effect.mapError(() => new AuthFailed({ message: FALLBACK_MESSAGE })),
  ),
);

/** The session a redirect sign-in left in the browser's cookie, as the app's credentials. */
export const sessionCredentialsAtom = authRuntime.fn((_: void, get) => sessionCredentials(get));

export const signOutAtom = authRuntime.fn((_: void, get) =>
  postAuth(authUrl(get, "/auth/sign-out"), {}).pipe(Effect.asVoid),
);
