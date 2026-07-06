import { describe, it, expect, vi } from "vitest";
import { Hono } from "hono";
import { Effect, Layer } from "effect";
import { AuthService } from "../auth";
import { UserService } from "./user-service";
import { handleGetUsers } from "./user-routes";

const mockUsers = [
  { id: "u1", name: "Alice", email: "alice@test.com", isGuest: false },
  { id: "u2", name: "Bob", email: "bob@test.com", isGuest: true },
];

const MockUserService = Layer.succeed(UserService, {
  getByIds: (ids) =>
    Effect.succeed(ids.length === 0 ? [] : mockUsers.filter((u) => ids.includes(u.id))),
});

const makeRouteApp = () => {
  const getByIds = vi.fn((ids: ReadonlyArray<string>) =>
    Effect.succeed(ids.length === 0 ? [] : mockUsers.filter((u) => ids.includes(u.id))),
  );
  const MockUsers = Layer.succeed(UserService, { getByIds });
  const MockAuth = Layer.succeed(AuthService, {
    handler: async () => new Response("ok"),
    getSession: (headers: Headers) => {
      const cookie = headers.get("cookie") ?? "";
      if (cookie.includes("valid-session")) {
        return Effect.succeed({
          user: { id: "u1", name: "Alice", email: "alice@test.com", isGuest: false },
        });
      }
      return Effect.succeed(null);
    },
    createGuestSession: (displayName: string) =>
      Effect.succeed({ userId: `guest-${displayName}`, token: `token-${displayName}` }),
  });
  const layer = Layer.mergeAll(MockUsers, MockAuth);
  const app = new Hono<{ Variables: { layer: typeof layer } }>();

  app.use("*", async (c, next) => {
    c.set("layer", layer);
    await next();
  });
  app.get("/users", handleGetUsers);

  return { app, getByIds };
};

describe("user-routes logic", () => {
  it("getByIds with multiple ids returns matching users", () =>
    Effect.gen(function* () {
      const users = yield* UserService;
      const result = yield* users.getByIds(["u1", "u2"]);
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe("Alice");
      expect(result[1].name).toBe("Bob");
    }).pipe(Effect.provide(MockUserService), Effect.runPromise));

  it("getByIds with empty array returns empty", () =>
    Effect.gen(function* () {
      const users = yield* UserService;
      const result = yield* users.getByIds([]);
      expect(result).toHaveLength(0);
    }).pipe(Effect.provide(MockUserService), Effect.runPromise));

  it("getByIds with non-existent id returns empty", () =>
    Effect.gen(function* () {
      const users = yield* UserService;
      const result = yield* users.getByIds(["unknown"]);
      expect(result).toHaveLength(0);
    }).pipe(Effect.provide(MockUserService), Effect.runPromise));

  it("getByIds with single id returns one user", () =>
    Effect.gen(function* () {
      const users = yield* UserService;
      const result = yield* users.getByIds(["u1"]);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("u1");
      expect(result[0].email).toBe("alice@test.com");
    }).pipe(Effect.provide(MockUserService), Effect.runPromise));

  it("rejects unauthenticated users lookup before querying users", async () => {
    const { app, getByIds } = makeRouteApp();

    const response = await app.request("http://localhost/users?ids=u1,u2");
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body).toEqual({ error: "Not authenticated" });
    expect(getByIds).not.toHaveBeenCalled();
  });

  it("redacts emails for users other than the requester", async () => {
    const { app, getByIds } = makeRouteApp();

    const response = await app.request("http://localhost/users?ids=u1,%20u2,,", {
      headers: { cookie: "better-auth.session_token=valid-session" },
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(getByIds).toHaveBeenCalledWith(["u1", "u2"]);
    expect(body).toEqual([
      { id: "u1", name: "Alice", email: "alice@test.com", isGuest: false },
      { id: "u2", name: "Bob", email: null, isGuest: true },
    ]);
  });
});
