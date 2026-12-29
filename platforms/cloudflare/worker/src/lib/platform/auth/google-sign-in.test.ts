import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Option, Redacted } from "effect";
import { memoryDatabase } from "@partyround/server-db/testing";
import { AuthConfig } from "../../runtime/config";
import { PublicUrls } from "../../runtime/public-urls";
import { mailerUnavailable } from "../email/mailer";
import { AuthAdapter, AuthAdapterLive } from "./auth-adapter";

const AUTH = "https://partyround.day/api/auth";
const CLIENT_ID = "test-client.apps.googleusercontent.com";

const adapterWith = (google: AuthConfig["Service"]["google"]) =>
  AuthAdapterLive.pipe(
    Layer.provideMerge(PublicUrls.layer),
    Layer.provide(
      Layer.succeed(AuthConfig, {
        secret: Option.some(Redacted.make("google-sign-in-test-secret-32-chars")),
        baseUrl: Option.some(AUTH),
        trustedOrigins: [],
        diagnosticToken: Option.none(),
        google,
      }),
    ),
    Layer.provide(Layer.suspend(memoryDatabase)),
    Layer.provide(mailerUnavailable),
  );

const startGoogle = AuthAdapter.use((auth) =>
  Effect.promise(() =>
    auth.handler(
      new Request(`${AUTH}/sign-in/social`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "https://partyround.day" },
        body: JSON.stringify({
          provider: "google",
          callbackURL: "https://partyround.day/login/google?redirectTo=%2Fapp%2Fdashboard",
        }),
      }),
    ),
  ),
);

describe("sign-in with Google", () => {
  it.effect("sends the browser to Google with the production callback", () =>
    Effect.gen(function* () {
      const response = yield* startGoogle;
      const body = (yield* Effect.promise(() => response.json())) as { url: string };

      const url = new URL(body.url);
      expect(url.origin).toBe("https://accounts.google.com");
      expect(url.searchParams.get("client_id")).toBe(CLIENT_ID);
      expect(url.searchParams.get("redirect_uri")).toBe(`${AUTH}/callback/google`);
    }).pipe(
      Effect.provide(
        adapterWith(
          Option.some({ clientId: CLIENT_ID, clientSecret: Redacted.make("test-secret") }),
        ),
      ),
    ),
  );

  it.effect("is refused when no Google client is configured", () =>
    Effect.gen(function* () {
      const response = yield* startGoogle;

      expect(response.status).toBeGreaterThanOrEqual(400);
    }).pipe(Effect.provide(adapterWith(Option.none()))),
  );
});
