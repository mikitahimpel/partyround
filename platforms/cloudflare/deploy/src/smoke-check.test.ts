import { describe, expect, it } from "@effect/vitest";
import { ConfigProvider, Effect } from "effect";
import { smokeResponseProblems, smokeTarget } from "./smoke-check.ts";

const HARDENED_HEADERS = {
  "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=()",
  "x-content-type-options": "nosniff",
  "strict-transport-security": "max-age=31536000",
};

const targetWith = (env: Record<string, string>) =>
  smokeTarget.pipe(
    Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromEnv({ env })),
  );

describe("smokeResponseProblems", () => {
  it("passes a healthy page with the deployed security headers", () => {
    expect(smokeResponseProblems({ status: 200, headers: HARDENED_HEADERS })).toEqual([]);
  });

  it("reports a failing status and every missing header", () => {
    const problems = smokeResponseProblems({ status: 503, headers: {} });
    expect(problems[0]).toBe("home page returned HTTP 503");
    expect(problems).toContain("missing content-security-policy");
    expect(problems).toHaveLength(6);
  });

  it("reports a header without its required part", () => {
    const headers = { ...HARDENED_HEADERS, "permissions-policy": "camera=()" };
    expect(smokeResponseProblems({ status: 200, headers })).toEqual([
      "permissions-policy is missing microphone=()",
    ]);
  });
});

describe("smokeTarget", () => {
  it.effect("prefers PRODUCTION_WEB_URL and tags the request with the commit", () =>
    Effect.gen(function* () {
      const target = yield* targetWith({
        PRODUCTION_WEB_URL: "https://partyround.example.dev",
        BETTER_AUTH_URL: "https://partyround.gimpelllll.workers.dev/api/auth",
        GITHUB_SHA: "abc123",
      });
      expect(target.href).toBe("https://partyround.example.dev/?deploy-smoke=abc123");
    }),
  );

  it.effect("falls back to BETTER_AUTH_URL's origin when the web URL is empty", () =>
    Effect.gen(function* () {
      const target = yield* targetWith({
        PRODUCTION_WEB_URL: "",
        BETTER_AUTH_URL: "https://partyround.gimpelllll.workers.dev/api/auth",
      });
      expect(target.origin).toBe("https://partyround.gimpelllll.workers.dev");
    }),
  );

  it.effect("refuses a non-HTTPS target", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(
        targetWith({ PRODUCTION_WEB_URL: "http://partyround.gimpelllll.workers.dev" }),
      );
      expect(error.message).toMatch(/must use https/);
    }),
  );
});
