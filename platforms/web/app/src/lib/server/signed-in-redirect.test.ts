import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchApi } from "$lib/server/api-proxy";
import { redirectSignedInVisitor } from "./signed-in-redirect";

vi.mock("$lib/server/api-proxy", () => ({
  fetchApi: vi.fn(),
}));

const eventAt = (path: string, sessionCookie?: string) => {
  const url = new URL(path, "https://partyround.test");
  return {
    url,
    request: new Request(url),
    cookies: {
      get: (name: string) => (name === "better-auth.session_token" ? sessionCookie : undefined),
    },
  };
};

afterEach(() => {
  vi.clearAllMocks();
});

describe("redirectSignedInVisitor", () => {
  it.each([
    ["/login", "/app/dashboard"],
    ["/signup", "/app/dashboard"],
    ["/login?redirectTo=%2Fapp%2Froom%2Fcreate", "/app/room/create"],
    ["/login?redirectTo=https%3A%2F%2Fevil.test", "/app/dashboard"],
  ])("sends a signed-in visitor of %s to %s", async (path, location) => {
    vi.mocked(fetchApi).mockResolvedValueOnce({ ok: true } as Response);

    await expect(redirectSignedInVisitor(eventAt(path, "session-token"))).rejects.toMatchObject({
      status: 302,
      location,
    });
  });

  it("keeps the page when the session is no longer valid", async () => {
    vi.mocked(fetchApi).mockResolvedValueOnce({ ok: false } as Response);

    await expect(redirectSignedInVisitor(eventAt("/login", "stale"))).resolves.toBeUndefined();
  });

  it.each(["/login", "/login?reason=session-ended"])(
    "keeps %s without asking the API when nothing calls for it",
    async (path) => {
      const sessionCookie = path.includes("reason") ? "session-token" : undefined;

      await expect(redirectSignedInVisitor(eventAt(path, sessionCookie))).resolves.toBeUndefined();
      expect(fetchApi).not.toHaveBeenCalled();
    },
  );
});
