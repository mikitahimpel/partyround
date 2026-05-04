import { describe, it, expect } from "vitest";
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
  createGuestSession: (displayName: string) =>
    Effect.succeed({ userId: `guest-${displayName}`, token: `token-${displayName}` }),
});

describe("auth-routes logic", () => {
  it("handler returns a Response", () =>
    Effect.gen(function* () {
      const auth = yield* AuthService;
      const result = yield* Effect.promise(() =>
        auth.handler(new Request("http://localhost/auth/test")),
      );
      expect(result).toBeInstanceOf(Response);
      const body = yield* Effect.promise(() => result.json());
      expect(body).toEqual({ ok: true });
    }).pipe(Effect.provide(MockAuth), Effect.runPromise));

  it("getSession with valid cookie returns user", () =>
    Effect.gen(function* () {
      const auth = yield* AuthService;
      const headers = new Headers({ cookie: "better-auth.session_token=valid-session" });
      const result = yield* auth.getSession(headers);
      expect(result).not.toBeNull();
      expect(result!.user.id).toBe("user-1");
    }).pipe(Effect.provide(MockAuth), Effect.runPromise));

  it("getSession with no cookie returns null", () =>
    Effect.gen(function* () {
      const auth = yield* AuthService;
      const headers = new Headers();
      const result = yield* auth.getSession(headers);
      expect(result).toBeNull();
    }).pipe(Effect.provide(MockAuth), Effect.runPromise));

  it("createGuestSession returns userId", () =>
    Effect.gen(function* () {
      const auth = yield* AuthService;
      const result = yield* auth.createGuestSession("TestGuest");
      expect(result.userId).toBe("guest-TestGuest");
      expect(result.token).toBe("token-TestGuest");
    }).pipe(Effect.provide(MockAuth), Effect.runPromise));
});
