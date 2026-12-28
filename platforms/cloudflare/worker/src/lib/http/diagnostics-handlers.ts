import { Effect, Option, Redacted } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { HttpServerRequest } from "effect/http";
import { PartyRoundApi } from "@partyround/protocol";
import { type AuthProbe } from "@partyround/protocol-auth";
import { NotFound } from "@partyround/protocol-http";
import { AuthService } from "@partyround/server-auth";
import { getLastAuthApiError } from "../platform/auth/auth-adapter";
import { AuthConfig } from "../runtime/config";
import { requestHeaders } from "./authentication";

const SESSION_PATH = "/auth/get-session";

const hiddenEndpoint = new NotFound({ message: "Not found" });

const errorName = (error: unknown) => (error instanceof Error ? error.name : "Error");

const contentTypeOf = (response: Response) =>
  response.headers.get("content-type")?.split(";")[0] ?? null;

const lastAuthApiErrorSummary = () => {
  const error = getLastAuthApiError();
  return error ? { name: error.name, status: error.status } : null;
};

const tokenMatches = (expected: Option.Option<Redacted.Redacted>, given: string | undefined) =>
  Option.isSome(expected) && given !== undefined && Redacted.value(expected.value) === given;

export const DiagnosticsHandlersLive = HttpApiBuilder.group(
  PartyRoundApi,
  "diagnostics",
  (handlers) =>
    Effect.gen(function* () {
      const auth = yield* AuthService;
      const config = yield* AuthConfig;

      const probeSession = Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest;
        const url = new URL(SESSION_PATH, request.originalUrl);
        const headers = yield* requestHeaders;
        return yield* Effect.tryPromise(() => auth.handler(new Request(url, { headers }))).pipe(
          Effect.map((response): AuthProbe => ({
            _tag: "Responded",
            status: response.status,
            contentType: contentTypeOf(response),
          })),
          Effect.catch((error) =>
            Effect.succeed<AuthProbe>({ _tag: "Threw", errorName: errorName(error.cause) }),
          ),
        );
      });

      return handlers.handle("auth", ({ headers }) =>
        Effect.gen(function* () {
          if (!tokenMatches(config.diagnosticToken, headers["x-diagnostic-token"])) {
            return yield* hiddenEndpoint;
          }
          const authProbe = yield* probeSession;
          return { authProbe, lastAuthApiError: lastAuthApiErrorSummary() };
        }),
      );
    }),
);
