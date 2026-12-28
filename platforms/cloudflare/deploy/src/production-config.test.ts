import { describe, expect, it } from "@effect/vitest";
import { ConfigProvider, Effect, Redacted } from "effect";
import { productionAuthConfig } from "./production-config.ts";

const VALID_SECRET = "abcdefghijklmnopqrstuvwxyz-1234567890";
const VALID_URL = "https://partyround.gimpelllll.workers.dev/api/auth";
// Real environments always carry unrelated variables; an empty one reads as no config at all.
const UNRELATED = { PATH: "/usr/bin" };

const loadWith = (env: Record<string, string>) =>
  productionAuthConfig.pipe(
    Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromEnv({ env })),
  );

const failureMessage = (env: Record<string, string>) =>
  loadWith(env).pipe(
    Effect.flip,
    Effect.map((error) => error.message),
  );

describe("productionAuthConfig", () => {
  it.effect("accepts a strong secret and a public HTTPS URL", () =>
    Effect.gen(function* () {
      const config = yield* loadWith({
        ...UNRELATED,
        BETTER_AUTH_SECRET: VALID_SECRET,
        BETTER_AUTH_URL: VALID_URL,
      });
      expect(config.url.origin).toBe("https://partyround.gimpelllll.workers.dev");
      expect(Redacted.value(config.secret)).toBe(VALID_SECRET);
    }),
  );

  it.effect("reports every missing setting at once", () =>
    Effect.gen(function* () {
      const message = yield* failureMessage(UNRELATED);
      expect(message).toMatch(/BETTER_AUTH_SECRET is required[\s\S]*BETTER_AUTH_URL is required/);
    }),
  );

  it.effect("rejects a weak secret and an insecure URL together", () =>
    Effect.gen(function* () {
      const message = yield* failureMessage({
        ...UNRELATED,
        BETTER_AUTH_SECRET: "short",
        BETTER_AUTH_URL: "http://localhost:5173/api/auth",
      });
      expect(message).toMatch(/at least 32 characters[\s\S]*must use https/);
      expect(message).not.toContain("short");
    }),
  );

  it.effect("rejects placeholders, padding, local hosts and URL extras", () =>
    Effect.gen(function* () {
      const placeholder = yield* failureMessage({
        ...UNRELATED,
        BETTER_AUTH_SECRET: "a".repeat(40),
        BETTER_AUTH_URL: "https://localhost/api/auth",
      });
      expect(placeholder).toMatch(/placeholder value[\s\S]*must not use a localhost/);

      const padded = yield* failureMessage({
        ...UNRELATED,
        BETTER_AUTH_SECRET: ` ${VALID_SECRET}`,
        BETTER_AUTH_URL: "https://user:pass@partyround.gimpelllll.workers.dev/api/auth?x=1",
      });
      expect(padded).toMatch(/leading or trailing whitespace/);
      expect(padded).toMatch(/must not contain credentials/);
      expect(padded).toMatch(/query string or fragment/);
    }),
  );
});
