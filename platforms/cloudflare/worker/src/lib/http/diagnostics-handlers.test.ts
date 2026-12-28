import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { makeTestApi } from "../../test-support/api-harness";
import { DIAGNOSTIC_TOKEN, fakeAuthService } from "../../test-support/fakes";

const probe = (token?: string) => ({
  path: "/diagnostics/auth",
  headers: token ? { "x-diagnostic-token": token } : undefined,
});

describe("GET /diagnostics/auth", () => {
  it.effect("hides itself without the diagnostic token", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const missing = yield* send(probe());
      const wrong = yield* send(probe("guess"));
      expect(missing.status).toBe(404);
      expect(wrong.status).toBe(404);
    }),
  );

  it.effect("reports how the auth handler answered", () =>
    Effect.gen(function* () {
      const answer = yield* makeTestApi()(probe(DIAGNOSTIC_TOKEN));
      expect(answer.body).toEqual({
        authProbe: { _tag: "Responded", status: 200, contentType: "application/json" },
        lastAuthApiError: null,
      });
    }),
  );

  it.effect("reports the error name when the auth handler throws", () =>
    Effect.gen(function* () {
      const handler = () => Promise.reject(new TypeError("boom"));
      const send = makeTestApi({ auth: fakeAuthService({ handler }) });
      const answer = yield* send(probe(DIAGNOSTIC_TOKEN));
      expect(answer.body).toMatchObject({ authProbe: { _tag: "Threw", errorName: "TypeError" } });
    }),
  );
});
