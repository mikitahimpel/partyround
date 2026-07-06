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
          resolve: (nextEvent) => applyHandle(index + 1, nextEvent),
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

const loadHooks = async (localDev: boolean): Promise<HookModule> => {
  vi.resetModules();
  vi.stubEnv("DEV", localDev);
  return import("./hooks.server");
};

const createEvent = (pathname: string, sessionCookie?: string): HandleInput["event"] => {
  const url = new URL(`https://partyround.test${pathname}`);

  return {
    url,
    request: new Request(url),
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

describe("server hooks", () => {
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
    ["/app/dashboard", "/login?redirectTo=%2Fapp%2Fdashboard"],
    ["/ru/app/dashboard", "/ru/login?redirectTo=%2Fapp%2Fdashboard"],
    ["/app/room/create?mode=quiz", "/login?redirectTo=%2Fapp%2Froom%2Fcreate%3Fmode%3Dquiz"],
    ["/ru/app/room/create?mode=quiz", "/ru/login?redirectTo=%2Fapp%2Froom%2Fcreate%3Fmode%3Dquiz"],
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
    ["/ru/app/dashboard", "/ru/login?redirectTo=%2Fapp%2Fdashboard"],
    ["/app/room/create?mode=quiz", "/login?redirectTo=%2Fapp%2Froom%2Fcreate%3Fmode%3Dquiz"],
    ["/ru/app/room/create?mode=quiz", "/ru/login?redirectTo=%2Fapp%2Froom%2Fcreate%3Fmode%3Dquiz"],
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
