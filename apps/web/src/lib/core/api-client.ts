import { getContext, setContext } from "svelte";
import { Effect, Layer, Option, Schema } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { HttpApiClient } from "effect/http-api";
import { isApiError, PartyRoundApi, type PartyRoundClient } from "@partyround/protocol";

const API_CTX = Symbol("api-client");
const AUTH_TOKEN_KEY = "authToken";
const FALLBACK_MESSAGE = "Request failed";

export type AuthPath = `/auth/${string}`;

export type ApiClient = {
  readonly call: <A>(request: (api: PartyRoundClient) => Effect.Effect<A, unknown>) => Promise<A>;
  readonly postAuth: (path: AuthPath, body: unknown) => Promise<unknown>;
};

export type ApiClientOptions = {
  readonly fetch?: typeof globalThis.fetch;
};

const AuthFailure = Schema.Struct({ message: Schema.String });
const decodeAuthFailure = Schema.decodeUnknownOption(AuthFailure);

const getStoredAuthToken = (): string | null => {
  if (typeof localStorage === "undefined" || typeof localStorage.getItem !== "function") {
    return null;
  }
  return localStorage.getItem(AUTH_TOKEN_KEY);
};

const withStoredToken = (request: HttpClientRequest.HttpClientRequest) => {
  const token = getStoredAuthToken();
  if (!token || request.headers.authorization) return request;
  return HttpClientRequest.bearerToken(request, token);
};

const toRequestError = (error: unknown) =>
  new Error(isApiError(error) ? error.message : FALLBACK_MESSAGE, { cause: error });

const fetchFrom = (options: ApiClientOptions): typeof globalThis.fetch =>
  options.fetch ?? ((input, init) => globalThis.fetch(input, init));

const fetchLayer = (options: ApiClientOptions) =>
  Layer.mergeAll(
    FetchHttpClient.layer,
    Layer.succeed(FetchHttpClient.RequestInit, { credentials: "include" }),
    Layer.succeed(FetchHttpClient.Fetch, fetchFrom(options)),
  );

const makeTypedClient = (baseUrl: string) =>
  HttpApiClient.make(PartyRoundApi, {
    baseUrl: new URL(baseUrl, globalThis.location?.origin ?? "http://localhost"),
    transformClient: HttpClient.mapRequest(withStoredToken),
  });

const authFailureMessage = async (response: Response) => {
  const body: unknown = await response.json().catch(() => null);
  return Option.match(decodeAuthFailure(body), {
    onNone: () => FALLBACK_MESSAGE,
    onSome: (failure) => failure.message,
  });
};

const makeAuthPoster =
  (baseUrl: string, options: ApiClientOptions) => async (path: AuthPath, body: unknown) => {
    const headers = new Headers({ "content-type": "application/json" });
    const token = getStoredAuthToken();
    if (token) headers.set("authorization", `Bearer ${token}`);
    const response = await fetchFrom(options)(`${baseUrl}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      credentials: "include",
    });
    if (!response.ok) throw new Error(await authFailureMessage(response));
    return response.json();
  };

export function createApiClient(baseUrl: string, options: ApiClientOptions = {}): ApiClient {
  const transport = fetchLayer(options);
  const client = Effect.runSync(makeTypedClient(baseUrl).pipe(Effect.provide(transport)));
  const run = <A>(effect: Effect.Effect<A, unknown>) =>
    Effect.runPromise(effect.pipe(Effect.mapError(toRequestError), Effect.provide(transport)));
  return {
    call: (request) => run(request(client)),
    postAuth: makeAuthPoster(baseUrl, options),
  };
}

export const setApiClient = (client: ApiClient) => setContext(API_CTX, client);
export const getApiClient = (): ApiClient => getContext(API_CTX);
