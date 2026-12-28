import { describe, expect, it, vi } from "@effect/vitest";
import type { Env } from "../../env";
import { Effect, Scheduler } from "effect";
import { syncScheduler } from "./sync-scheduler";
import { edgeFor, handleWorkerRequest } from "./worker-edge";

const makeEnv = () => {
  const roomFetch = vi.fn(async (_request: Request) => new Response("room"));
  const idFromName = vi.fn((name: string) => `id:${name}`);
  const get = vi.fn(() => ({ fetch: roomFetch }));
  const env = {
    DB: {},
    IMAGES: {},
    ROOM_DO: { idFromName, get },
    BETTER_AUTH_SECRET: "test-secret-with-enough-characters",
    BETTER_AUTH_URL: "http://localhost:1337",
  } as unknown as Env;
  return { env, roomFetch, idFromName };
};

describe("handleWorkerRequest", () => {
  it("runs the shared runtime on the sync scheduler", async () => {
    const { env } = makeEnv();

    const scheduler = await edgeFor(env).runtime.runPromise(Effect.service(Scheduler.Scheduler));

    expect(scheduler).toBe(syncScheduler);
  });

  it("hands the WebSocket handshake to the room's Durable Object unchanged", async () => {
    const { env, roomFetch, idFromName } = makeEnv();
    const request = new Request("http://localhost/ws/room/ABC123?userId=u1", {
      headers: { Upgrade: "websocket" },
    });

    const response = await handleWorkerRequest(request, env);

    expect(await response.text()).toBe("room");
    expect(idFromName).toHaveBeenCalledWith("ABC123");
    expect(roomFetch).toHaveBeenCalledWith(request);
  });

  it("hands a display's WebSocket handshake to the same Durable Object", async () => {
    const { env, roomFetch, idFromName } = makeEnv();
    const request = new Request("http://localhost/ws/room/ABC123/display?displayId=d1", {
      headers: { Upgrade: "websocket" },
    });

    await handleWorkerRequest(request, env);

    expect(idFromName).toHaveBeenCalledWith("ABC123");
    expect(roomFetch).toHaveBeenCalledWith(request);
  });

  it("keeps the room's internal endpoints private", async () => {
    const { env, roomFetch } = makeEnv();
    const request = new Request("http://localhost/ws/room/ABC123/admission");

    const response = await handleWorkerRequest(request, env);

    expect(response.status).toBe(404);
    expect(roomFetch).not.toHaveBeenCalled();
  });

  it("mounts the better-auth handler as-is under /auth", async () => {
    const { env } = makeEnv();
    const request = new Request("http://localhost:1337/auth/ok");

    const response = await handleWorkerRequest(request, env);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  it("serves the HttpApi for everything else", async () => {
    const { env } = makeEnv();
    const request = new Request("http://localhost/rooms/ABC123/join", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ displayName: "" }),
    });

    const response = await handleWorkerRequest(request, env);

    expect(response.status).toBe(400);
  });

  it("answers 404 for an unknown route", async () => {
    const { env } = makeEnv();

    const response = await handleWorkerRequest(new Request("http://localhost/nope"), env);

    expect(response.status).toBe(404);
  });
});
