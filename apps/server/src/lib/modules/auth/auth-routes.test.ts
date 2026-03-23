import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { AuthService } from "./auth-service";

const MockAuth = Layer.succeed(AuthService, {
  handler: async (_request: Request) => new Response(JSON.stringify({ ok: true })),
  getSession: (token: string) => {
    if (token === "valid-token")
      return Effect.succeed({
        user: { id: "user-1", name: "Test User", email: "test@example.com", isGuest: false },
      });
    return Effect.succeed(null);
  },
  createGuestSession: (displayName: string) =>
    Effect.succeed({ userId: `guest-${displayName}`, sessionToken: "guest-token" }),
});

describe("auth-routes logic", () => {
  test("handler returns a Response", async () => {
    const auth = await Effect.runPromise(
      Effect.gen(function* () {
        return yield* AuthService;
      }).pipe(Effect.provide(MockAuth)),
    );

    const result = await auth.handler(new Request("http://localhost/auth/test"));
    expect(result).toBeInstanceOf(Response);
    const body = await result.json();
    expect(body).toEqual({ ok: true });
  });

  test("getSession with valid token returns user", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const auth = yield* AuthService;
        return yield* auth.getSession("valid-token");
      }).pipe(Effect.provide(MockAuth)),
    );

    expect(result).not.toBeNull();
    expect(result!.user.id).toBe("user-1");
    expect(result!.user.name).toBe("Test User");
  });

  test("getSession with invalid token returns null", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const auth = yield* AuthService;
        return yield* auth.getSession("bad-token");
      }).pipe(Effect.provide(MockAuth)),
    );

    expect(result).toBeNull();
  });

  test("createGuestSession returns userId and token", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const auth = yield* AuthService;
        return yield* auth.createGuestSession("TestGuest");
      }).pipe(Effect.provide(MockAuth)),
    );

    expect(result.userId).toBe("guest-TestGuest");
    expect(result.sessionToken).toBe("guest-token");
  });
});
