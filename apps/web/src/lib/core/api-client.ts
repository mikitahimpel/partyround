import { getContext, setContext } from "svelte";

const API_CTX = Symbol("api-client");

export type ApiClient = {
  readonly fetch: (path: string, init?: RequestInit) => Promise<Response>;
  readonly get: <T = unknown>(path: string) => Promise<T>;
  readonly post: <T = unknown>(path: string, body: unknown) => Promise<T>;
};

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => undefined);

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data && typeof data.error === "string"
        ? data.error
        : typeof data === "object" &&
            data !== null &&
            "message" in data &&
            typeof data.message === "string"
          ? data.message
          : `Request failed with status ${response.status}`;

    throw new Error(message);
  }

  return data as T;
}

const getStoredAuthToken = (): string | null => {
  if (typeof localStorage === "undefined" || typeof localStorage.getItem !== "function") {
    return null;
  }
  return localStorage.getItem("authToken");
};

export function createApiClient(baseUrl: string): ApiClient {
  const authFetch = (path: string, init?: RequestInit): Promise<Response> => {
    const headers = new Headers(init?.headers);
    const token = getStoredAuthToken();

    headers.set("Content-Type", "application/json");
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return globalThis.fetch(`${baseUrl}${path}`, {
      ...init,
      headers,
      credentials: "include",
    });
  };

  return {
    fetch: authFetch,
    get: async <T = unknown>(path: string): Promise<T> => {
      const response = await authFetch(path);
      return parseJsonResponse<T>(response);
    },
    post: async <T = unknown>(path: string, body: unknown): Promise<T> => {
      const response = await authFetch(path, {
        method: "POST",
        body: JSON.stringify(body),
      });
      return parseJsonResponse<T>(response);
    },
  };
}

export const setApiClient = (client: ApiClient) => setContext(API_CTX, client);
export const getApiClient = (): ApiClient => getContext(API_CTX);
