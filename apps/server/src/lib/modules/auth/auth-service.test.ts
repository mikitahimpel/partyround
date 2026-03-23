import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { AuthService, AuthServiceLive } from "./auth-service";
import { AuthAdapter } from "./auth-adapter";

const MockAuthAdapter = Layer.succeed(AuthAdapter, {
  handler: async (_request: Request) => new Response("ok"),
  api: {
    getSession: async ({ headers }: { headers: Headers }) => {
      const token = headers.get("Authorization")?.replace("Bearer ", "");
      if (token === "valid-token") {
        return {
          user: { id: "user-1", name: "Test User", email: "test@example.com" },
        };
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
  test("getSession returns user for valid token", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const auth = yield* AuthService;
        return yield* auth.getSession("valid-token");
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result).not.toBeNull();
    expect(result!.user.id).toBe("user-1");
    expect(result!.user.name).toBe("Test User");
    expect(result!.user.email).toBe("test@example.com");
    expect(result!.user.isGuest).toBe(false);
  });

  test("getSession returns null for invalid token", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const auth = yield* AuthService;
        return yield* auth.getSession("invalid-token");
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result).toBeNull();
  });
});
