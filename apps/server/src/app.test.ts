import { describe, expect, test, vi } from "vitest";
import { app } from "./app";
import type { Env } from "./env";

describe("app routes", () => {
  test.each([
    ["auth", "http://localhost/auth/get-session"],
    ["users", "http://localhost/users/me"],
    ["rooms", "http://localhost/rooms/ABC123"],
  ])("matches mounted %s routes", async (_name, url) => {
    const env = {
      DB: {},
      IMAGES: {},
      ROOM_DO: {
        idFromName: vi.fn(),
        get: vi.fn(),
      },
    } as unknown as Env;

    const response = await app.fetch(new Request(url), env);

    expect(await response.text()).not.toBe("404 Not Found");
  });

  test("proxies room state requests to the room Durable Object", async () => {
    const durableObjectFetch = vi.fn().mockResolvedValue(Response.json({ ok: true }));
    const idFromName = vi.fn().mockReturnValue("room-id");
    const get = vi.fn().mockReturnValue({ fetch: durableObjectFetch });
    const env = {
      DB: {},
      IMAGES: {},
      ROOM_DO: { idFromName, get },
    } as unknown as Env;

    const request = new Request("http://localhost/ws/room/ABC123/state", {
      headers: { Authorization: "Bearer token" },
    });

    const response = await app.fetch(request, env);

    expect(response.status).toBe(200);
    expect(idFromName).toHaveBeenCalledWith("ABC123");
    expect(get).toHaveBeenCalledWith("room-id");
    expect(durableObjectFetch).toHaveBeenCalledWith(request);
  });

  test("uses the Durable Object room runtime in development", async () => {
    const runtimeEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } })
      .process?.env;
    const previousNodeEnv = runtimeEnv?.NODE_ENV;
    if (runtimeEnv) runtimeEnv.NODE_ENV = "development";

    try {
      const durableObjectFetch = vi.fn().mockResolvedValue(Response.json({ ok: true }));
      const idFromName = vi.fn().mockReturnValue("room-id");
      const get = vi.fn().mockReturnValue({ fetch: durableObjectFetch });
      const env = {
        DB: {},
        IMAGES: {},
        ROOM_DO: { idFromName, get },
      } as unknown as Env;

      const request = new Request("http://localhost/ws/room/ABC123", {
        headers: { Authorization: "Bearer token" },
      });

      const response = await app.fetch(request, env);

      expect(response.status).toBe(200);
      expect(idFromName).toHaveBeenCalledWith("ABC123");
      expect(durableObjectFetch).toHaveBeenCalledWith(request);
    } finally {
      if (runtimeEnv) {
        if (previousNodeEnv === undefined) {
          delete runtimeEnv.NODE_ENV;
        } else {
          runtimeEnv.NODE_ENV = previousNodeEnv;
        }
      }
    }
  });

  test("hides diagnostics when the diagnostic token is missing", async () => {
    const env = {
      DIAGNOSTIC_TOKEN: "diag-secret",
      BETTER_AUTH_SECRET: "auth-secret",
    } as unknown as Env;

    const response = await app.fetch(new Request("http://localhost/diagnostics/auth"), env);
    const text = await response.text();

    expect(response.status).toBe(404);
    expect(text).toBe(JSON.stringify({ error: "Not found" }));
    expect(text).not.toContain("diag-secret");
    expect(text).not.toContain("auth-secret");
  });

  test("authorized diagnostics omit binding, body, and stack details", async () => {
    const env = {
      DB: undefined,
      IMAGES: {},
      ROOM_DO: {
        idFromName: vi.fn(),
        get: vi.fn(),
      },
      BETTER_AUTH_SECRET: "auth-secret",
      BETTER_AUTH_URL: "https://auth.internal.example",
      DIAGNOSTIC_TOKEN: "diag-secret",
    } as unknown as Env;

    const response = await app.fetch(
      new Request("http://localhost/diagnostics/auth", {
        headers: { "x-diagnostic-token": "diag-secret" },
      }),
      env,
    );
    const body = await response.json();
    const serialized = JSON.stringify(body);

    expect(response.status).toBe(200);
    expect(body).not.toHaveProperty("env");
    expect(body).toHaveProperty("authProbe");
    expect((body as any).authProbe).not.toHaveProperty("body");
    expect(serialized).not.toContain("auth-secret");
    expect(serialized).not.toContain("diag-secret");
    expect(serialized).not.toContain("auth.internal.example");
    expect(serialized).not.toContain("stack");
    expect(serialized).not.toContain("message");
    expect(serialized).not.toContain("configured");
    expect(serialized).not.toContain("length");
  });
});
