import { ByteSize, Effect, Layer, ManagedRuntime } from "effect";
import { HttpIncomingMessage, HttpRouter, HttpServer } from "effect/http";
import { HttpApiBuilder, HttpApiMiddleware } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import type { Env } from "../../env";
import { AuthenticationLive } from "../http/authentication";
import { ApiHandlersLive } from "../http/handlers";
import { AuthService } from "../modules/auth";
import { AppServicesLive } from "./app-layer";
import { WorkerEnv } from "./worker-env";

const MAX_BODY_KIBIBYTES = 128;
const AUTH_PREFIX = "/auth/";
// A player joins at /ws/room/:code, a paired display watches at /ws/room/:code/display.
const ROOM_SOCKET_PATH = /^\/ws\/room\/([^/]+)(?:\/display)?$/;

const BodyLimitLive = Layer.succeed(
  HttpIncomingMessage.MaxBodySize,
  ByteSize.kibibytes(MAX_BODY_KIBIBYTES),
);

type WorkerEdge = {
  readonly api: (request: Request) => Promise<Response>;
  readonly runtime: ManagedRuntime.ManagedRuntime<Layer.Success<typeof AppServicesLive>, unknown>;
};

const makeEdge = (env: Env): WorkerEdge => {
  const memoMap = Layer.makeMemoMapUnsafe();
  const services = AppServicesLive.pipe(Layer.provide(WorkerEnv.layer(env)));
  const apiLayer = HttpApiBuilder.layer(PartyRoundApi).pipe(
    Layer.provide(ApiHandlersLive),
    Layer.provide(AuthenticationLive),
    Layer.provide(HttpApiMiddleware.layerProblemDetails({ includeDetails: true })),
    Layer.provide(services),
    Layer.provide(BodyLimitLive),
    Layer.provide(HttpServer.layerServices),
  );
  const web = HttpRouter.toWebHandler(apiLayer, { memoMap });
  const runtime = ManagedRuntime.make(services, { memoMap });
  return { api: (request) => web.handler(request), runtime };
};

const edges = new WeakMap<Env, WorkerEdge>();

const edgeFor = (env: Env) => {
  const existing = edges.get(env);
  if (existing) return existing;
  const edge = makeEdge(env);
  edges.set(env, edge);
  return edge;
};

const handleAuth = async (edge: WorkerEdge, request: Request) => {
  const response = await edge.runtime.runPromise(
    AuthService.use((auth) =>
      Effect.promise(() => auth.handler(new Request(request.url, request))),
    ),
  );
  return new Response(response.body, response);
};

// The original Request goes to the Durable Object unchanged: the Workers runtime strips
// `Upgrade` when a Request is rebuilt from `init.headers`, which turns the WebSocket
// handshake into a plain GET.
const proxyRoomSocket = (env: Env, roomCode: string, request: Request) =>
  env.ROOM_DO.get(env.ROOM_DO.idFromName(decodeURIComponent(roomCode))).fetch(request);

export const handleWorkerRequest = (request: Request, env: Env): Promise<Response> => {
  const { pathname } = new URL(request.url);
  const roomSocket = ROOM_SOCKET_PATH.exec(pathname);
  if (roomSocket) return proxyRoomSocket(env, roomSocket[1]!, request);
  const edge = edgeFor(env);
  if (pathname.startsWith(AUTH_PREFIX)) return handleAuth(edge, request);
  return edge.api(request);
};
