import { afterEach, describe, expect, it, vi } from "vitest";

type HookModule = typeof import("./hooks.server");
type HandleInput = Parameters<HookModule["handle"]>[0];
type TestEvent = HandleInput["event"];
type TestResolve = HandleInput["resolve"];
type TestHandle = (input: {
  event: TestEvent;
  resolve: TestResolve;
}) => Response | Promise<Response>;

vi.mock("@sveltejs/kit/hooks", () => ({
  sequence:
    (...handlers: TestHandle[]) =>
    ({ event, resolve }: { event: TestEvent; resolve: TestResolve }) => {
      const applyHandle = (
        index: number,
        currentEvent: TestEvent,
      ): Response | Promise<Response> => {
        const handler = handlers[index];

        if (!handler) {
          return resolve(currentEvent);
        }

        return handler({
          event: currentEvent,
          resolve: async (nextEvent) => applyHandle(index + 1, nextEvent),
        });
      };

      return applyHandle(0, event);
    },
}));

vi.mock("$lib/paraglide/server", () => ({
  paraglideMiddleware: vi.fn(
    (
      request: Request,
      resolve: (args: { request: Request; locale: string }) => Response | Promise<Response>,
    ) => resolve({ request, locale: "en" }),
  ),
}));

vi.mock("$lib/server/api-proxy", () => ({
  fetchApi: vi.fn(),
}));

// Each test re-imports hooks.server after vi.resetModules, so it pays for a cold module graph
// (SvelteKit, paraglide, auth helpers). On a busy machine or a CI runner that alone can pass
// vitest's 5 s default.
const COLD_IMPORT_TIMEOUT_MS = 30_000;

const loadHooks = async (localDev: boolean): Promise<HookModule> => {
  vi.resetModules();
  vi.stubEnv("DEV", localDev);
  return import("./hooks.server");
};

const createEvent = (
  pathname: string,
  sessionCookie?: string,
  origin = "https://partyround.test",
  localeCookie?: string,
): HandleInput["event"] => {
  const url = new URL(pathname, origin);
  const headers = localeCookie ? { cookie: `PARAGLIDE_LOCALE=${localeCookie}` } : undefined;

  return {
    url,
    request: new Request(url, { headers }),
    cookies: {
      get: vi.fn((name: string) =>
        name === "better-auth.session_token" ? sessionCookie : undefined,
      ),
    },
    platform: undefined,
  } as unknown as HandleInput["event"];
};

const createResolve = () =>
  vi.fn(() => new Response("ok", { status: 200 })) as unknown as HandleInput["resolve"];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("server hooks", { timeout: COLD_IMPORT_TIMEOUT_MS }, () => {
  it("adds versioned browser security headers to production responses", async () => {
    const hooks = await loadHooks(false);
    const response = await hooks.handle({
      event: createEvent("/"),
      resolve: createResolve(),
    });

    expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(response.headers.get("content-security-policy")).toContain(
      "connect-src 'self' ws: wss:",
    );
    expect(response.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(response.headers.get("permissions-policy")).toContain("microphone=()");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("strict-transport-security")).toBe("max-age=31536000");
  });

  it("preserves proxied response status, body, cookies, and upstream headers", async () => {
    const hooks = await loadHooks(false);
    const upstream = new Response('{"ok":true}', {
      status: 201,
      headers: {
        "content-type": "application/json",
        "set-cookie": "session=abc; Path=/; HttpOnly",
        "x-upstream": "partyround-api",
      },
    });

    const response = hooks.addSecurityResponseHeaders(
      upstream,
      new URL("https://partyround.test/api/auth/sign-in"),
      false,
    );

    expect(response.status).toBe(201);
    expect(await response.text()).toBe('{"ok":true}');
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(response.headers.get("set-cookie")).toContain("session=abc");
    expect(response.headers.get("x-upstream")).toBe("partyround-api");
  });

  it("does not send HSTS for local HTTP development", async () => {
    const hooks = await loadHooks(true);
    const response = await hooks.handle({
      event: createEvent("/", undefined, "http://localhost:5173"),
      resolve: createResolve(),
    });

    expect(response.headers.get("content-security-policy")).toBeTruthy();
    expect(response.headers.has("strict-transport-security")).toBe(false);
  });

  it("adds security headers to production 404 responses from the hook", async () => {
    const hooks = await loadHooks(false);
    const response = await hooks.handle({
      event: createEvent("/dev/lobby"),
      resolve: createResolve(),
    });

    expect(response.status).toBe(404);
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("strict-transport-security")).toBe("max-age=31536000");
  });

  it("redacts browser-facing production error diagnostics", async () => {
    const hooks = await loadHooks(false);
    const error = new Error("database password leaked");
    error.stack = "Error: database password leaked\n    at loadSecret (server.ts:10:1)";

    const message = hooks.formatClientErrorMessage(error, "Internal Error", false);

    expect(message).toBe(hooks.GENERIC_ERROR_MESSAGE);
    expect(message).not.toContain("database password leaked");
    expect(message).not.toContain("loadSecret");
  });

  it("keeps browser-facing diagnostics available for local development", async () => {
    const hooks = await loadHooks(true);
    const error = new TypeError("bad preview state");
    error.stack = "TypeError: bad preview state\n    at preview (dev.ts:3:1)";

    const message = hooks.formatClientErrorMessage(error, "Internal Error", true);

    expect(message).toContain("TypeError");
    expect(message).toContain("bad preview state");
    expect(message).toContain("preview");
  });

  it("recognizes dev preview route paths", async () => {
    const hooks = await loadHooks(true);

    expect(hooks.isDevPreviewPath("/dev/lobby")).toBe(true);
    expect(hooks.isDevPreviewPath("/ru/dev/lobby")).toBe(true);
    expect(hooks.isDevPreviewPath("/developer")).toBe(false);
    expect(hooks.isDevPreviewPath("/app/dev/lobby")).toBe(false);
  });

  it("blocks dev preview routes outside local development only", async () => {
    const hooks = await loadHooks(false);

    expect(hooks.shouldBlockDevPreviewPath("/dev/lobby", false)).toBe(true);
    expect(hooks.shouldBlockDevPreviewPath("/ru/dev/lobby", false)).toBe(true);
    expect(hooks.shouldBlockDevPreviewPath("/dev/lobby", true)).toBe(false);
    expect(hooks.shouldBlockDevPreviewPath("/app/dashboard", false)).toBe(false);
  });

  it.each(["/dev/lobby", "/ru/dev/lobby"])(
    "returns a 404 from the exported handle for %s in production",
    async (pathname) => {
      const hooks = await loadHooks(false);
      const resolve = createResolve();

      const response = await hooks.handle({
        event: createEvent(pathname),
        resolve,
      });

      expect(response.status).toBe(404);
      expect(await response.text()).toBe("Not found");
      expect(resolve).not.toHaveBeenCalled();
    },
  );

  it.each(["/dev/lobby", "/ru/dev/lobby"])(
    "allows %s through the exported handle in local development",
    async (pathname) => {
      const hooks = await loadHooks(true);
      const resolve = createResolve();

      const response = await hooks.handle({
        event: createEvent(pathname),
        resolve,
      });

      expect(response.status).toBe(200);
      expect(await response.text()).toBe("ok");
      expect(resolve).toHaveBeenCalledOnce();
    },
  );

  it.each([
    ["/ru/app/room/ABC123", "/app/room/ABC123"],
    ["/ru/app/dashboard?tab=1", "/app/dashboard?tab=1"],
    ["/ru/join/ABC123", "/join/ABC123"],
  ])("opens %s at its plain address with Russian kept in the cookie", async (path, location) => {
    const hooks = await loadHooks(false);
    const resolve = createResolve();

    const response = await hooks.handle({
      event: createEvent(path, "session-token"),
      resolve,
    });

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(location);
    expect(response.headers.get("set-cookie")).toMatch(/^PARAGLIDE_LOCALE=ru; Path=\//);
    expect(resolve).not.toHaveBeenCalled();
  });

  it("leaves Russian public pages at their /ru address", async () => {
    const hooks = await loadHooks(false);
    expect(hooks.cookieLocaleRedirect(new URL("https://partyround.test/ru/login"))).toBeUndefined();
    expect(hooks.cookieLocaleRedirect(new URL("https://partyround.test/ru"))).toBeUndefined();
    expect(hooks.cookieLocaleRedirect(new URL("https://partyround.test/app/x"))).toBeUndefined();
  });

  it("opens a public page in the language a guest chose before", async () => {
    const hooks = await loadHooks(false);
    const russian = "PARAGLIDE_LOCALE=ru";
    expect(
      hooks
        .rememberedLocaleRedirect(new URL("https://partyround.test/"), russian)
        ?.headers.get("location"),
    ).toBe("/ru");
    expect(
      hooks
        .rememberedLocaleRedirect(new URL("https://partyround.test/login?x=1"), russian)
        ?.headers.get("location"),
    ).toBe("/ru/login?x=1");
  });

  it("leaves addresses alone when nothing calls for another language", async () => {
    const hooks = await loadHooks(false);
    const at = (path: string) => new URL(`https://partyround.test${path}`);
    expect(hooks.rememberedLocaleRedirect(at("/"), null)).toBeUndefined();
    expect(hooks.rememberedLocaleRedirect(at("/"), "PARAGLIDE_LOCALE=en")).toBeUndefined();
    expect(hooks.rememberedLocaleRedirect(at("/ru/login"), "PARAGLIDE_LOCALE=en")).toBeUndefined();
    expect(
      hooks.rememberedLocaleRedirect(at("/app/dashboard"), "PARAGLIDE_LOCALE=ru"),
    ).toBeUndefined();
    expect(hooks.rememberedLocaleRedirect(at("/join/ABC"), "PARAGLIDE_LOCALE=ru")).toBeUndefined();
  });

  it("keeps the language of a first visit to a prefixed page, never over a choice", async () => {
    const hooks = await loadHooks(false);
    const at = (path: string) => new URL(`https://partyround.test${path}`);
    expect(hooks.firstVisitLocaleCookie(at("/ru"), null)).toMatch(/^PARAGLIDE_LOCALE=ru;/);
    expect(hooks.firstVisitLocaleCookie(at("/ru"), "PARAGLIDE_LOCALE=en")).toBeUndefined();
    expect(hooks.firstVisitLocaleCookie(at("/"), null)).toBeUndefined();
  });

  it("sends a host who chose Russian in the app to the Russian login page", async () => {
    const hooks = await loadHooks(false);

    await expect(
      hooks.handle({
        event: createEvent("/app/dashboard", undefined, undefined, "ru"),
        resolve: createResolve(),
      }),
    ).rejects.toMatchObject({ status: 302, location: "/ru/login?redirectTo=%2Fapp%2Fdashboard" });
  });

  it.each([
    ["/login", "/app/dashboard"],
    ["/signup", "/app/dashboard"],
    ["/login?redirectTo=%2Fapp%2Froom%2Fcreate", "/app/room/create"],
  ])("sends a signed-in visitor of %s into the app", async (path, location) => {
    const hooks = await loadHooks(false);
    const { fetchApi } = await import("$lib/server/api-proxy");
    vi.mocked(fetchApi).mockResolvedValueOnce({ ok: true } as Response);

    await expect(
      hooks.handle({ event: createEvent(path, "session-token"), resolve: createResolve() }),
    ).rejects.toMatchObject({ status: 302, location });
  });

  it.each(["/login", "/login?reason=session-ended"])(
    "keeps %s for a visitor with no valid session",
    async (path) => {
      const hooks = await loadHooks(false);
      const { fetchApi } = await import("$lib/server/api-proxy");
      vi.mocked(fetchApi).mockResolvedValueOnce({ ok: false } as Response);

      const response = await hooks.handle({
        event: createEvent(path, "session-token"),
        resolve: createResolve(),
      });
      expect(response.status).toBe(200);
    },
  );

  it.each([
    ["/app/dashboard", "/login?redirectTo=%2Fapp%2Fdashboard"],
    ["/app/room/create?mode=quiz", "/login?redirectTo=%2Fapp%2Froom%2Fcreate%3Fmode%3Dquiz"],
  ])("preserves auth intent when redirecting unauthenticated %s", async (path, location) => {
    const hooks = await loadHooks(false);

    await expect(
      hooks.handle({
        event: createEvent(path),
        resolve: createResolve(),
      }),
    ).rejects.toMatchObject({ status: 302, location });
  });

  it.each([
    ["/app/dashboard", "/login?redirectTo=%2Fapp%2Fdashboard"],
    ["/app/room/create?mode=quiz", "/login?redirectTo=%2Fapp%2Froom%2Fcreate%3Fmode%3Dquiz"],
  ])("preserves auth intent when redirecting invalid-session %s", async (path, location) => {
    const hooks = await loadHooks(false);
    const { fetchApi } = await import("$lib/server/api-proxy");
    vi.mocked(fetchApi).mockResolvedValueOnce({ ok: false } as Response);

    await expect(
      hooks.handle({
        event: createEvent(path, "session-token"),
        resolve: createResolve(),
      }),
    ).rejects.toMatchObject({ status: 302, location });
  });
});
