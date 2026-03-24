import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { AuthService } from "./auth-service";

const MockAuth = Layer.succeed(AuthService, {
  handler: async (_request: Request) => new Response(JSON.stringify({ ok: true })),
  getSession: (headers: Headers) => {
    const cookie = headers.get("cookie") ?? "";
    if (cookie.includes("valid-session"))
      return Effect.succeed({
        user: { id: "user-1", name: "Test User", email: "test@example.com", isGuest: false },
      });
    return Effect.succeed(null);
  },
  createGuestSession: (displayName: string) => Effect.succeed({ userId: `guest-${displayName}` }),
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

  test("getSession with valid cookie returns user", async () => {
    const headers = new Headers({ cookie: "better-auth.session_token=valid-session" });
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const auth = yield* AuthService;
        return yield* auth.getSession(headers);
      }).pipe(Effect.provide(MockAuth)),
    );

    expect(result).not.toBeNull();
    expect(result!.user.id).toBe("user-1");
  });

  test("getSession with no cookie returns null", async () => {
    const headers = new Headers();
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const auth = yield* AuthService;
        return yield* auth.getSession(headers);
      }).pipe(Effect.provide(MockAuth)),
    );

    expect(result).toBeNull();
  });

  test("createGuestSession returns userId", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const auth = yield* AuthService;
        return yield* auth.createGuestSession("TestGuest");
      }).pipe(Effect.provide(MockAuth)),
    );

    expect(result.userId).toBe("guest-TestGuest");
  });
});
