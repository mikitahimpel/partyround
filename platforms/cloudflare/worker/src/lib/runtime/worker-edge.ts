import { ByteSize, Effect, Layer, ManagedRuntime, Option } from "effect";
import { HttpIncomingMessage, HttpRouter, HttpServer } from "effect/http";
import { HttpApiBuilder, HttpApiMiddleware } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import type { Env } from "../../env";
import { AuthenticationLive } from "../http/authentication";
import { ApiHandlersLive } from "../http/handlers";
import { AuthAdapter } from "../platform/auth/auth-adapter";
import { AuthService } from "@partyround/server-auth";
import { MCP_PATH } from "../platform/mcp/mcp-server";
import { unverifiedSubject } from "../platform/mcp/mcp-routing";
import { AppServicesLive } from "./app-layer";
import { PublicUrls } from "./public-urls";
import { watchStall } from "./stall-watch";
import { SyncSchedulerLive } from "./sync-scheduler";
import { WorkerEnv } from "./worker-env";

const MAX_BODY_KIBIBYTES = 128;
const AUTH_PREFIX = "/auth/";
// A player joins at /ws/room/:code, a paired display watches at /ws/room/:code/display.
const ROOM_SOCKET_PATH = /^\/ws\/room\/([^/]+)(?:\/display)?$/;
// OAuth discovery for MCP clients (RFC 8414, RFC 9728, OIDC), served by better-auth's provider.
const OAUTH_DISCOVERY_DOCUMENTS = [
  "oauth-authorization-server",
  "oauth-protected-resource",
  "openid-configuration",
];
const OAUTH_DISCOVERY_PATH = new RegExp(
  `^/\\.well-known/(?:${OAUTH_DISCOVERY_DOCUMENTS.join("|")})(?:/|$)`,
);
const UNAUTHORIZED = 401;

const BodyLimitLive = Layer.succeed(
  HttpIncomingMessage.MaxBodySize,
  ByteSize.kibibytes(MAX_BODY_KIBIBYTES),
);

type WorkerEdge = {
  readonly api: (request: Request) => Promise<Response>;
  /** Whether the HttpApi's layers are built; requests before that wait for the build. */
  readonly apiReady: () => boolean;
  readonly runtime: ManagedRuntime.ManagedRuntime<Layer.Success<typeof AppServicesLive>, unknown>;
};

const makeEdge = (env: Env): WorkerEdge => {
  const memoMap = Layer.makeMemoMapUnsafe();
  const services = AppServicesLive.pipe(
    Layer.provide(WorkerEnv.layer(env)),
    Layer.provideMerge(SyncSchedulerLive),
  );
  const apiLayer = HttpApiBuilder.layer(PartyRoundApi).pipe(
    Layer.provide(ApiHandlersLive),
    Layer.provide(AuthenticationLive),
    Layer.provide(HttpApiMiddleware.layerProblemDetails({ includeDetails: true })),
    Layer.provide(services),
    Layer.provide(BodyLimitLive),
    Layer.provide(HttpServer.layerServices),
    Layer.provideMerge(SyncSchedulerLive),
  );
  const web = HttpRouter.toWebHandler(apiLayer, { memoMap });
  let built = false;
  web.ready().then(
    () => (built = true),
    () => undefined,
  );
  const runtime = ManagedRuntime.make(services, { memoMap });
  return { api: (request) => web.handler(request), apiReady: () => built, runtime };
};

const edges = new WeakMap<Env, WorkerEdge>();

/** The isolate's edge for `env`, built on first use and shared by every request after it. */
export const edgeFor = (env: Env) => {
  const existing = edges.get(env);
  if (existing) return existing;
  const edge = makeEdge(env);
  edges.set(env, edge);
  return edge;
};

// better-auth routes on the path of its public URL (`/api/auth` behind the web app's proxy),
// while the Worker receives its own `/auth/*` mount.
const toPublicAuthPath = (request: Request, authPath: string) => {
  const url = new URL(request.url);
  if (url.pathname.startsWith(AUTH_PREFIX)) {
    url.pathname = `${authPath}/${url.pathname.slice(AUTH_PREFIX.length)}`;
  }
  return new Request(url, request);
};

const handleAuth = async (edge: WorkerEdge, request: Request) => {
  const response = await edge.runtime.runPromise(
    Effect.gen(function* () {
      const auth = yield* AuthService;
      const { authPath } = yield* PublicUrls;
      return yield* Effect.promise(() => auth.handler(toPublicAuthPath(request, authPath)));
    }),
  );
  return new Response(response.body, response);
};

// The original Request goes to the Durable Object unchanged: the Workers runtime strips
// `Upgrade` when a Request is rebuilt from `init.headers`, which turns the WebSocket
// handshake into a plain GET.
const proxyRoomSocket = (env: Env, roomCode: string, request: Request) =>
  env.ROOM_DO.get(env.ROOM_DO.idFromName(decodeURIComponent(roomCode))).fetch(request);

// A token without a readable subject cannot pick a user's MCP Durable Object; better-auth answers
// with the challenge that starts (or restarts) the client's authorization.
const challengeMcp = (edge: WorkerEdge, request: Request) =>
  edge.runtime.runPromise(
    AuthAdapter.use((auth) => {
      const refuse = async () => new Response(null, { status: UNAUTHORIZED });
      return Effect.promise(() => auth.guardMcpRequest(refuse)(request));
    }),
  );

const routeMcp = (env: Env, request: Request) => {
  const subject = unverifiedSubject(request);
  if (Option.isNone(subject)) return challengeMcp(edgeFor(env), request);
  return env.MCP_DO.get(env.MCP_DO.idFromName(subject.value)).fetch(request);
};

const routeRequest = (request: Request, env: Env, pathname: string): Promise<Response> => {
  const roomSocket = ROOM_SOCKET_PATH.exec(pathname);
  if (roomSocket) return proxyRoomSocket(env, roomSocket[1]!, request);
  if (pathname === MCP_PATH) return routeMcp(env, request);
  const edge = edgeFor(env);
  if (pathname.startsWith(AUTH_PREFIX)) return handleAuth(edge, request);
  if (OAUTH_DISCOVERY_PATH.test(pathname)) return handleAuth(edge, request);
  return edge.api(request);
};

const routeOf = (pathname: string) => {
  if (ROOM_SOCKET_PATH.test(pathname)) return "room-socket";
  if (pathname === MCP_PATH) return "mcp";
  if (pathname.startsWith(AUTH_PREFIX) || OAUTH_DISCOVERY_PATH.test(pathname)) return "auth";
  return "api";
};

const edgeState = (env: Env) => () => {
  const edge = edges.get(env);
  return { edgeCreated: edge !== undefined, apiReady: edge?.apiReady() ?? false };
};

export const handleWorkerRequest = (request: Request, env: Env): Promise<Response> => {
  const { pathname } = new URL(request.url);
  const route = `${request.method} ${routeOf(pathname)} ${pathname}`;
  return watchStall(route, () => routeRequest(request, env, pathname), edgeState(env));
};
