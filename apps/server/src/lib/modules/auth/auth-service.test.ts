import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { AuthService, AuthServiceLive } from "./auth-service";
import { AuthAdapter } from "./auth-adapter";

const MockAuthAdapter = Layer.succeed(AuthAdapter, {
  handler: async (_request: Request) => new Response("ok"),
  api: {
    getSession: async ({ headers }: { headers: Headers }) => {
      const cookie = headers.get("cookie") ?? "";
      if (cookie.includes("valid-session")) {
        return { user: { id: "user-1", name: "Test User", email: "test@example.com" } };
      }
      return null;
    },
    signUpEmail: async () => ({
      user: { id: "guest-1" },
      token: "guest-token",
    }),
  },
});

const TestLayer = AuthServiceLive.pipe(Layer.provide(MockAuthAdapter));

describe("AuthService", () => {
  test("getSession returns user for valid session cookie", async () => {
    const headers = new Headers({ cookie: "better-auth.session_token=valid-session" });
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const auth = yield* AuthService;
        return yield* auth.getSession(headers);
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result).not.toBeNull();
    expect(result!.user.id).toBe("user-1");
    expect(result!.user.name).toBe("Test User");
    expect(result!.user.isGuest).toBe(false);
  });

  test("getSession returns null for no session", async () => {
    const headers = new Headers();
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const auth = yield* AuthService;
        return yield* auth.getSession(headers);
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result).toBeNull();
  });
});
