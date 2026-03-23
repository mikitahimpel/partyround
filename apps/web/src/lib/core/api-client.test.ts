import { describe, test, expect, vi, beforeEach } from "vitest";
import { createApiClient } from "./api-client";

describe("createApiClient", () => {
  const mockResponse = (data: unknown) =>
    new Response(JSON.stringify(data), {
      headers: { "Content-Type": "application/json" },
    });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test("get sends GET request and returns JSON", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse({ id: 1 }));
    const client = createApiClient("http://localhost:3000", () => null);

    const result = await client.get<{ id: number }>("/users");

    expect(fetchSpy).toHaveBeenCalledOnce();
    const [url] = fetchSpy.mock.calls[0];
    expect(url).toBe("http://localhost:3000/users");
    expect(result).toEqual({ id: 1 });
  });

  test("post sends POST request with body", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse({ ok: true }));
    const client = createApiClient("http://localhost:3000", () => null);

    const result = await client.post<{ ok: boolean }>("/rooms", { name: "Test" });

    expect(fetchSpy).toHaveBeenCalledOnce();
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("http://localhost:3000/rooms");
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe(JSON.stringify({ name: "Test" }));
    expect(result).toEqual({ ok: true });
  });

  test("includes Authorization header when token is present", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse({}));
    const client = createApiClient("http://localhost:3000", () => "my-token");

    await client.get("/test");

    const [, init] = fetchSpy.mock.calls[0];
    const headers = init?.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer my-token");
  });

  test("does not include Authorization header when token is null", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse({}));
    const client = createApiClient("http://localhost:3000", () => null);

    await client.get("/test");

    const [, init] = fetchSpy.mock.calls[0];
    const headers = init?.headers as Headers;
    expect(headers.get("Authorization")).toBeNull();
  });

  test("always sets Content-Type to application/json", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse({}));
    const client = createApiClient("http://localhost:3000", () => null);

    await client.get("/test");

    const [, init] = fetchSpy.mock.calls[0];
    const headers = init?.headers as Headers;
    expect(headers.get("Content-Type")).toBe("application/json");
  });
});
