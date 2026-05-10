import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { createApiClient } from "./api-client";

describe("createApiClient", () => {
  const storage = new Map<string, string>();

  const mockResponse = (data: unknown, init?: ResponseInit) =>
    new Response(JSON.stringify(data), {
      headers: { "Content-Type": "application/json" },
      ...init,
    });

  beforeEach(() => {
    vi.restoreAllMocks();
    storage.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
      clear: () => {
        storage.clear();
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("get sends GET request and returns JSON", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse({ id: 1 }));
    const client = createApiClient("http://localhost:3000");

    const result = await client.get<{ id: number }>("/users");

    expect(fetchSpy).toHaveBeenCalledOnce();
    const [url] = fetchSpy.mock.calls[0];
    expect(url).toBe("http://localhost:3000/users");
    expect(result).toEqual({ id: 1 });
  });

  test("post sends POST request with body", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse({ ok: true }));
    const client = createApiClient("http://localhost:3000");

    const result = await client.post<{ ok: boolean }>("/rooms", { name: "Test" });

    expect(fetchSpy).toHaveBeenCalledOnce();
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("http://localhost:3000/rooms");
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe(JSON.stringify({ name: "Test" }));
    expect(result).toEqual({ ok: true });
  });

  test("sends credentials include for cookies", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse({}));
    const client = createApiClient("http://localhost:3000");

    await client.get("/test");

    const [, init] = fetchSpy.mock.calls[0];
    expect(init?.credentials).toBe("include");
  });

  test("always sets Content-Type to application/json", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse({}));
    const client = createApiClient("http://localhost:3000");

    await client.get("/test");

    const [, init] = fetchSpy.mock.calls[0];
    const headers = init?.headers as Headers;
    expect(headers.get("Content-Type")).toBe("application/json");
  });

  test("sends stored bearer token when present", async () => {
    localStorage.setItem("authToken", "token-123");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse({}));
    const client = createApiClient("http://localhost:3000");

    await client.get("/rooms");

    const [, init] = fetchSpy.mock.calls[0];
    const headers = init?.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer token-123");
  });

  test("does not overwrite an explicit Authorization header", async () => {
    localStorage.setItem("authToken", "stored-token");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse({}));
    const client = createApiClient("http://localhost:3000");

    await client.fetch("/rooms", { headers: { Authorization: "Bearer explicit-token" } });

    const [, init] = fetchSpy.mock.calls[0];
    const headers = init?.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer explicit-token");
  });

  test("throws API error messages for failed JSON responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      mockResponse({ error: "Nope" }, { status: 401 }),
    );
    const client = createApiClient("http://localhost:3000");

    await expect(client.get("/private")).rejects.toThrow("Nope");
  });

  test("throws API message values for failed JSON responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      mockResponse(
        { message: "Invalid email or password", code: "INVALID_EMAIL_OR_PASSWORD" },
        { status: 401 },
      ),
    );
    const client = createApiClient("http://localhost:3000");

    await expect(client.get("/private")).rejects.toThrow("Invalid email or password");
  });

  test("throws status fallback for failed non-JSON responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("not json", { status: 500 }));
    const client = createApiClient("http://localhost:3000");

    await expect(client.post("/rooms", {})).rejects.toThrow("Request failed with status 500");
  });
});
