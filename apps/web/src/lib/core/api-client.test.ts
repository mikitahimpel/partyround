import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { createRecordingApiClient } from "./api-client.test-support";

const room = {
  id: "r1",
  code: "ABC123",
  name: "Lobby",
  mode: "quiz",
  status: "created",
  maxPlayers: 8,
  createdBy: "u1",
  coverImageUrl: null,
  settings: { maxPlayers: 8 },
};

describe("createApiClient", () => {
  const storage = new Map<string, string>();

  beforeEach(() => {
    storage.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("calls typed endpoints under the base URL and decodes the answer", async () => {
    const { apiClient, requests } = createRecordingApiClient(() => Response.json(room));

    const result = await apiClient.call((api) => api.rooms.get({ params: { code: "ABC123" } }));

    expect(requests[0]).toMatchObject({ method: "GET", path: "/api/rooms/ABC123" });
    expect(result).toEqual(room);
  });

  test("encodes payloads as JSON", async () => {
    const { apiClient, requests } = createRecordingApiClient(() => Response.json(room));
    const payload = { name: "Lobby", mode: "quiz" as const, settings: { maxPlayers: 8 } };

    await apiClient.call((api) => api.rooms.create({ payload }));

    expect(requests[0]).toMatchObject({ method: "POST", path: "/api/rooms", body: payload });
  });

  test("sends cookies with every request", async () => {
    const { apiClient, fetch } = createRecordingApiClient(() => Response.json([]));

    await apiClient.call((api) => api.rooms.list());

    expect(fetch.mock.calls[0]?.[1]?.credentials).toBe("include");
  });

  test("sends the stored bearer token when present", async () => {
    localStorage.setItem("authToken", "token-123");
    const { apiClient, requests } = createRecordingApiClient(() => Response.json([]));

    await apiClient.call((api) => api.rooms.list());

    expect(requests[0]?.headers.get("authorization")).toBe("Bearer token-123");
  });

  test("rejects with the API error message", async () => {
    const { apiClient } = createRecordingApiClient(() =>
      Response.json({ _tag: "Conflict", message: "Room is full" }, { status: 409 }),
    );

    const joining = apiClient.call((api) =>
      api.rooms.join({ params: { code: "ABC123" }, payload: {} }),
    );

    await expect(joining).rejects.toThrow("Room is full");
  });

  test("rejects with a neutral message when the answer is not an API error", async () => {
    const { apiClient } = createRecordingApiClient(() => new Response("oops", { status: 502 }));

    await expect(apiClient.call((api) => api.rooms.list())).rejects.toThrow("Request failed");
  });

  test("posts to better-auth as-is and returns its JSON", async () => {
    const { apiClient, requests } = createRecordingApiClient(() => Response.json({ ok: true }));

    const result = await apiClient.postAuth("/auth/sign-out", {});

    expect(requests[0]).toMatchObject({ method: "POST", path: "/api/auth/sign-out", body: {} });
    expect(result).toEqual({ ok: true });
  });

  test("rejects with better-auth's message", async () => {
    const { apiClient } = createRecordingApiClient(() =>
      Response.json({ message: "Invalid email or password" }, { status: 401 }),
    );

    const login = apiClient.postAuth("/auth/sign-in/email", { email: "a@b.c", password: "x" });

    await expect(login).rejects.toThrow("Invalid email or password");
  });
});
