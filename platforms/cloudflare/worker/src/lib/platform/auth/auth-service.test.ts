import { describe, it, expect, vi } from "vitest";
import { Effect, Layer, Option, Redacted } from "effect";
import { AuthService } from "@partyround/server-auth";
import { AuthServiceLive } from "./auth-service-live";
import { AuthConfig } from "../../runtime/config";
import { AuthAdapter } from "./auth-adapter";

const TEST_SECRET = "test-auth-secret-at-least-16-characters";
const signUpEmail = vi.fn(async () => ({
  user: { id: "guest-1" },
  token: "guest-token",
}));

const MockAuthAdapter = Layer.succeed(AuthAdapter, {
  handler: async (_request: Request) => new Response("ok"),
  guardMcpRequest: () => async () => new Response(null, { status: 401 }),
  emailAvailable: false,
  googleAvailable: false,
  api: {
    getSession: async ({ headers }: { headers: Headers }) => {
      const cookie = headers.get("cookie") ?? "";
      const session = { createdAt: new Date() };
      if (cookie.includes("legacy-guest-session")) {
        return {
          user: {
            id: "legacy-guest-1",
            name: "Legacy Guest",
            email: "guest-old-id@partyround.local",
            emailVerified: false,
          },
          session,
        };
      }
      if (cookie.includes("valid-session")) {
        return {
          user: { id: "user-1", name: "Test User", email: "test@example.com", emailVerified: true },
          session,
        };
      }
      return null;
    },
    signUpEmail,
    listUserAccounts: async () => [],
    setPassword: async () => ({}),
    unlinkAccount: async () => ({}),
    sendVerificationEmail: async () => ({}),
  },
});

const TestAuthConfig = Layer.succeed(AuthConfig, {
  secret: Option.some(Redacted.make(TEST_SECRET)),
  baseUrl: Option.none(),
  trustedOrigins: [],
  diagnosticToken: Option.none(),
  google: Option.none(),
});

const TestLayer = AuthServiceLive.pipe(
  Layer.provide(MockAuthAdapter),
  Layer.provide(TestAuthConfig),
);

describe("AuthService", () => {
  it("getSession returns user for valid session cookie", () =>
    Effect.gen(function* () {
      const auth = yield* AuthService;
      const headers = new Headers({ cookie: "better-auth.session_token=valid-session" });
      const result = yield* auth.getSession(headers);
      expect(result).not.toBeNull();
      expect(result!.user.id).toBe("user-1");
      expect(result!.user.name).toBe("Test User");
      expect(result!.user.isGuest).toBe(false);
    }).pipe(Effect.provide(TestLayer), Effect.runPromise));

  it("getSession returns null for no session", () =>
    Effect.gen(function* () {
      const auth = yield* AuthService;
      const headers = new Headers();
      const result = yield* auth.getSession(headers);
      expect(result).toBeNull();
    }).pipe(Effect.provide(TestLayer), Effect.runPromise));

  it("correctly marks legacy persistent guest sessions", () =>
    Effect.gen(function* () {
      const auth = yield* AuthService;
      const result = yield* auth.getSession(new Headers({ cookie: "legacy-guest-session" }));

      expect(result?.user.isGuest).toBe(true);
    }).pipe(Effect.provide(TestLayer), Effect.runPromise));

  it("creates stateless guest tokens without persistent Better Auth rows or sessions", () =>
    Effect.gen(function* () {
      signUpEmail.mockClear();
      const auth = yield* AuthService;

      const first = yield* auth.createGuestSession("Alice");
      const second = yield* auth.createGuestSession("Alice");

      expect(first.userId).toMatch(/^guest-/);
      expect(first.token).toMatch(/^prg\./);
      expect(second.userId).not.toBe(first.userId);
      expect(signUpEmail).not.toHaveBeenCalled();
    }).pipe(Effect.provide(TestLayer), Effect.runPromise));

  it("authenticates a valid guest bearer token and marks the identity as guest", () =>
    Effect.gen(function* () {
      const auth = yield* AuthService;
      const guestSession = yield* auth.createGuestSession("Alice");
      const result = yield* auth.getSession(
        new Headers({ authorization: `Bearer ${guestSession.token}` }),
      );

      expect(result?.user).toEqual({
        id: guestSession.userId,
        name: "Alice",
        email: null,
        isGuest: true,
      });
    }).pipe(Effect.provide(TestLayer), Effect.runPromise));

  it("rejects a tampered guest bearer token", () =>
    Effect.gen(function* () {
      const auth = yield* AuthService;
      const guestSession = yield* auth.createGuestSession("Alice");
      const [prefix, payload, signature] = guestSession.token.split(".");
      const tamperedSignature = `${signature[0] === "A" ? "B" : "A"}${signature.slice(1)}`;
      const tampered = `${prefix}.${payload}.${tamperedSignature}`;
      const result = yield* auth.getSession(new Headers({ authorization: `Bearer ${tampered}` }));

      expect(result).toBeNull();
    }).pipe(Effect.provide(TestLayer), Effect.runPromise));
});
