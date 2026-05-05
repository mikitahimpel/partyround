import { describe, expect, test, vi } from "vitest";
import { app } from "./app";
import type { Env } from "./worker";

describe("app routes", () => {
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
    expect(durableObjectFetch).toHaveBeenCalledWith(request.url, {
      method: "GET",
      headers: request.headers,
    });
  });
});
