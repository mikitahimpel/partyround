import { Config, Effect, Schedule, Schema } from "effect";
import { HttpClient } from "effect/http";
import { PublicHttpsUrl } from "./production-config.ts";

// The headers platforms/web/app/src/hooks.server.ts sets on every page, and the part of each
// that matters.
const REQUIRED_HEADERS: Readonly<Record<string, ReadonlyArray<string>>> = {
  "content-security-policy": ["frame-ancestors 'none'"],
  "referrer-policy": ["strict-origin-when-cross-origin"],
  "permissions-policy": ["camera=()", "microphone=()"],
  "x-content-type-options": ["nosniff"],
  "strict-transport-security": ["max-age="],
};
const SMOKE_URL_SETTINGS = "PRODUCTION_WEB_URL or BETTER_AUTH_URL";
const USER_AGENT = "partyround-deploy-smoke/1";
// A fresh deploy can take a few seconds to reach every edge; 1 + 2 + 4 s of retries covers it.
const RETRY_TIMES = 3;
const FIRST_RETRY_DELAY = "1 second";
const REQUEST_TIMEOUT = "10 seconds";

export interface SmokeResponse {
  readonly status: number;
  readonly headers: Readonly<Record<string, string | undefined>>;
}

export class SmokeCheckError extends Schema.TaggedError<SmokeCheckError>()("SmokeCheckError", {
  message: Schema.String,
}) {}

const headerProblems = (name: string, value: string | undefined): ReadonlyArray<string> => {
  if (!value) {
    return [`missing ${name}`];
  }
  const lowerValue = value.toLowerCase();
  return (REQUIRED_HEADERS[name] ?? [])
    .filter((required) => !lowerValue.includes(required.toLowerCase()))
    .map((required) => `${name} is missing ${required}`);
};

/** Every reason the home page response is not a healthy, hardened deploy; empty when it is. */
export const smokeResponseProblems = (response: SmokeResponse): ReadonlyArray<string> => {
  const statusProblems =
    response.status >= 200 && response.status < 300
      ? []
      : [`home page returned HTTP ${response.status}`];
  const headerList = Object.keys(REQUIRED_HEADERS).flatMap((name) =>
    headerProblems(name, response.headers[name]),
  );
  return [...statusProblems, ...headerList];
};

const optionalSetting = (name: string) => Config.String(name).pipe(Config.withDefault(""));

/** The production home page, from PRODUCTION_WEB_URL, else BETTER_AUTH_URL's origin. */
export const smokeTarget = Effect.gen(function* () {
  const webUrl = yield* optionalSetting("PRODUCTION_WEB_URL");
  const authUrl = yield* optionalSetting("BETTER_AUTH_URL");
  const configured = webUrl === "" ? authUrl : webUrl;
  const validated = yield* Schema.decodeUnknownEffect(PublicHttpsUrl(SMOKE_URL_SETTINGS))(
    configured,
  );
  const commit = yield* optionalSetting("GITHUB_SHA");
  const target = new URL("/", new URL(validated).origin);
  // A unique query string keeps a cached page from passing for the new deploy.
  target.searchParams.set("deploy-smoke", commit === "" ? Date.now().toString() : commit);
  return target;
});

const checkOnce = (target: URL) =>
  HttpClient.get(target, {
    headers: { "cache-control": "no-cache", "user-agent": USER_AGENT },
  }).pipe(
    Effect.timeout(REQUEST_TIMEOUT),
    Effect.flatMap((response) => {
      const problems = smokeResponseProblems(response);
      return problems.length === 0
        ? Effect.void
        : Effect.fail(
            new SmokeCheckError({
              message: `Production smoke check failed:\n- ${problems.join("\n- ")}`,
            }),
          );
    }),
  );

/** Fetches the home page until it is healthy, or fails after the last retry. */
export const checkProduction = Effect.fn("checkProduction")(function* (target: URL) {
  yield* checkOnce(target).pipe(
    Effect.retry({ schedule: Schedule.exponential(FIRST_RETRY_DELAY), times: RETRY_TIMES }),
    Effect.mapError(
      (error) =>
        new SmokeCheckError({
          message: `Production origin ${target.origin} was not healthy after deployment: ${error.message}`,
        }),
    ),
  );
});
