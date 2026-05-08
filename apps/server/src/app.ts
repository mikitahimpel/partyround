import { Hono } from "hono";
import { Effect, Layer } from "effect";
import type { Env } from "./env";
import { AuthService, getLastAuthApiError } from "./lib/modules/auth";
import { authRoutes, handleAuthRoute } from "./lib/modules/auth/auth-routes";
import {
  handleCreateRoom,
  handleGenerateQuiz,
  handleGetRoom,
  handleJoinRoom,
  handleListRooms,
  handleSuggestRoles,
  handleUpdateRoom,
  roomRoutes,
} from "./lib/modules/room/room-routes";
import { handleCurrentUser, handleGetUsers, userRoutes } from "./lib/modules/user/user-routes";
import { buildWorkerLayer } from "./lib/layers";
import { runWithLayer } from "./lib/run-effect";
import {
  handleLocalRoomAction,
  handleLocalRoomSocket,
  handleLocalRoomState,
  isLocalRoomRuntimeEnabled,
} from "./lib/modules/game/local-room-runtime";

export type HonoEnv = { Bindings: Env; Variables: { layer: Layer.Layer<any, any, any> } };

const proxyRoomRequest = (c: {
  env: Env;
  req: { param: (name: string) => string; raw: Request };
}) => {
  const roomCode = c.req.param("roomCode");
  const id = c.env.ROOM_DO.idFromName(roomCode);
  const stub = c.env.ROOM_DO.get(id);
  const request = c.req.raw;
  const init: RequestInit = {
    method: request.method,
    headers: request.headers,
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }

  return stub.fetch(request.url, init);
};

const summarizeBinding = (value: unknown) => ({
  configured: value !== undefined && value !== null,
  type: typeof value,
  isString: typeof value === "string",
  length: typeof value === "string" ? value.length : undefined,
});

const serializeThrown = (error: unknown) => ({
  name: error && typeof error === "object" ? (error as { name?: string }).name : undefined,
  message: error instanceof Error ? error.message : String(error),
  stack: error instanceof Error ? error.stack : undefined,
});

const base = new Hono<HonoEnv>()
  .use("/*", async (c, next) => {
    if (new URL(c.req.url).pathname === "/diagnostics/auth") {
      await next();
      return;
    }

    if (!c.env?.DB) {
      return c.json(
        { error: "Cloudflare bindings not available. Ensure platform.env is configured." },
        503,
      );
    }
    c.set("layer", buildWorkerLayer(c.env));
    await next();
  })
  .get("/diagnostics/auth", async (c) => {
    if (!c.env.DIAGNOSTIC_TOKEN || c.req.header("x-diagnostic-token") !== c.env.DIAGNOSTIC_TOKEN) {
      return c.json({ error: "Not found" }, 404);
    }

    const envSummary = {
      db: summarizeBinding(c.env.DB),
      roomDo: summarizeBinding(c.env.ROOM_DO),
      images: summarizeBinding(c.env.IMAGES),
      betterAuthSecret: summarizeBinding(c.env.BETTER_AUTH_SECRET),
      betterAuthUrl: summarizeBinding(c.env.BETTER_AUTH_URL),
      diagnosticToken: summarizeBinding(c.env.DIAGNOSTIC_TOKEN),
    };

    try {
      const authUrl = new URL("/auth/get-session", c.req.url);
      const layer = buildWorkerLayer(c.env);
      const response = await runWithLayer(
        Effect.flatMap(AuthService, (service) =>
          Effect.promise(() =>
            service.handler(new Request(authUrl, { headers: c.req.raw.headers })),
          ),
        ),
        layer,
      );

      return c.json({
        env: envSummary,
        authProbe: {
          status: response.status,
          contentType: response.headers.get("content-type"),
          body: await response.text(),
        },
        lastAuthApiError: getLastAuthApiError(),
      });
    } catch (error) {
      return c.json({
        env: envSummary,
        authProbe: {
          thrown: serializeThrown(error),
        },
        lastAuthApiError: getLastAuthApiError(),
      });
    }
  })
  .all("/auth/*", handleAuthRoute)
  .get("/users/me", handleCurrentUser)
  .get("/users", handleGetUsers)
  .post("/rooms", handleCreateRoom)
  .get("/rooms", handleListRooms)
  .post("/rooms/:code/join", handleJoinRoom)
  .post("/rooms/:code/suggest-roles", handleSuggestRoles)
  .post("/rooms/:code/generate-quiz", handleGenerateQuiz)
  .get("/rooms/:code", handleGetRoom)
  .put("/rooms/:code", handleUpdateRoom)
  .route("/auth", authRoutes)
  .route("/rooms", roomRoutes)
  .route("/users", userRoutes)
  .get("/ws/room/:roomCode/state", (c) =>
    isLocalRoomRuntimeEnabled() ? handleLocalRoomState(c) : proxyRoomRequest(c),
  )
  .post("/ws/room/:roomCode/action", (c) =>
    isLocalRoomRuntimeEnabled()
      ? handleLocalRoomAction(c)
      : new Response("Not Found", { status: 404 }),
  )
  .get("/ws/room/:roomCode", (c) =>
    isLocalRoomRuntimeEnabled() ? handleLocalRoomSocket(c) : proxyRoomRequest(c),
  );

export const app = base;
export type AppType = typeof base;
