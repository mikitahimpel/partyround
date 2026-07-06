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
  handleQuizChat,
  handleSuggestRoles,
  handleUpdateRoom,
  roomRoutes,
} from "./lib/modules/room/room-routes";
import { handleCurrentUser, handleGetUsers, userRoutes } from "./lib/modules/user/user-routes";
import { buildWorkerLayer } from "./lib/layers";
import { runWithLayer } from "./lib/run-effect";

export type HonoEnv = { Bindings: Env; Variables: { layer: Layer.Layer<any, any, any> } };

const proxyRoomRequest = (c: {
  env: Env;
  req: { param: (name: string) => string; raw: Request };
}) => {
  const roomCode = c.req.param("roomCode");
  const id = c.env.ROOM_DO.idFromName(roomCode);
  const stub = c.env.ROOM_DO.get(id);
  // Pass the original Request through unchanged. The Workers runtime strips
  // `Upgrade` (and other forbidden headers) when a Request is reconstructed
  // from `init.headers`, which would silently turn a WebSocket handshake into
  // a plain GET and make the DO answer with 404.
  return stub.fetch(c.req.raw);
};

const getDiagnosticErrorName = (error: unknown) =>
  error && typeof error === "object" && typeof (error as { name?: unknown }).name === "string"
    ? (error as { name: string }).name
    : "Error";

const sanitizeLastAuthApiError = (error: ReturnType<typeof getLastAuthApiError>) =>
  error
    ? {
        recorded: true,
        name: error.name,
        status: error.status,
      }
    : null;

const getContentType = (headers: Headers) => headers.get("content-type")?.split(";")[0] ?? null;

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
        authProbe: {
          status: response.status,
          contentType: getContentType(response.headers),
        },
        lastAuthApiError: sanitizeLastAuthApiError(getLastAuthApiError()),
      });
    } catch (error) {
      return c.json({
        authProbe: {
          thrown: true,
          errorName: getDiagnosticErrorName(error),
        },
        lastAuthApiError: sanitizeLastAuthApiError(getLastAuthApiError()),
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
  .post("/rooms/:code/quiz-chat", handleQuizChat)
  .get("/rooms/:code", handleGetRoom)
  .put("/rooms/:code", handleUpdateRoom)
  .route("/auth", authRoutes)
  .route("/rooms", roomRoutes)
  .route("/users", userRoutes)
  .get("/ws/room/:roomCode/state", (c) => proxyRoomRequest(c))
  .post("/ws/room/:roomCode/action", () => new Response("Not Found", { status: 404 }))
  .get("/ws/room/:roomCode", (c) => proxyRoomRequest(c));

export const app = base;
export type AppType = typeof base;
