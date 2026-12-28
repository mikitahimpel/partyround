import { Effect, Schema } from "effect";
import {
  HttpClient,
  HttpClientRequest,
  HttpClientResponse,
  HttpIncomingMessage,
} from "effect/http";
import { Atom } from "effect/reactivity";
import { httpTransportAtom, sessionConfigAtom } from "@partyround/client-session";

export class ConsentFailed extends Schema.TaggedError<ConsentFailed>()("ConsentFailed", {
  message: Schema.String,
}) {}

/** The fields an OAuth client registered about itself, as better-auth shows them publicly. */
export const OAuthClientInfo = Schema.Struct({
  client_id: Schema.String,
  client_name: Schema.optional(Schema.String),
  client_uri: Schema.optional(Schema.String),
  logo_uri: Schema.optional(Schema.String),
});
export type OAuthClientInfo = typeof OAuthClientInfo.Type;

const ConsentAnswer = Schema.Struct({ redirect: Schema.Literal(true), url: Schema.String });

const CLIENT_LOOKUP_FAILED = "Could not load the app asking for access";
const CONSENT_FAILED = "Could not save your answer";

const oauthRuntime = Atom.runtime((get) => get(httpTransportAtom));

const authUrl = (apiUrl: string, path: string) => `${apiUrl}/auth${path}`;

const failWith = (message: string) => () => Effect.fail(new ConsentFailed({ message }));

/** The app behind an authorization request, for the consent screen. */
export const oauthClientAtom = Atom.family((clientId: string) =>
  oauthRuntime.atom((get) => {
    const query = new URLSearchParams({ client_id: clientId });
    return HttpClient.get(
      authUrl(get(sessionConfigAtom).apiUrl, `/oauth2/public-client?${query.toString()}`),
    ).pipe(
      Effect.flatMap(HttpClientResponse.filterStatusOk),
      Effect.flatMap(HttpIncomingMessage.schemaBodyJson(OAuthClientInfo)),
      Effect.catch(failWith(CLIENT_LOOKUP_FAILED)),
    );
  }),
);

type ConsentInput = { readonly accept: boolean; readonly oauthQuery: string };

/** Answers the consent screen; better-auth says where to send the browser next. */
export const consentAtom = oauthRuntime.fn((input: ConsentInput, get) => {
  const request = HttpClientRequest.post(
    authUrl(get(sessionConfigAtom).apiUrl, "/oauth2/consent"),
  ).pipe(HttpClientRequest.bodyJsonUnsafe({ accept: input.accept, oauth_query: input.oauthQuery }));
  return HttpClient.execute(request).pipe(
    Effect.flatMap(HttpClientResponse.filterStatusOk),
    Effect.flatMap(HttpIncomingMessage.schemaBodyJson(ConsentAnswer)),
    Effect.map((answer) => answer.url),
    Effect.catch(failWith(CONSENT_FAILED)),
  );
});
