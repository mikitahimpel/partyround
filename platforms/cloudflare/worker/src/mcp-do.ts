import { DurableObject } from "cloudflare:workers";
import { Context, Layer, ManagedRuntime } from "effect";
import { SyncSchedulerLive } from "./lib/runtime/sync-scheduler";
import { HttpRouter, HttpServer } from "effect/http";
import type { Env } from "./env";
import { McpGate } from "./lib/platform/mcp/mcp-gate";
import { McpHttpLive, McpLinksLive } from "./lib/platform/mcp/mcp-server";
import { McpPrincipal, McpQuota } from "@partyround/server-mcp";
import { AppServicesLive } from "./lib/runtime/app-layer";
import { WorkerEnv } from "./lib/runtime/worker-env";

const mcpServicesFor = (env: Env) =>
  Layer.mergeAll(McpGate.layer, McpLinksLive).pipe(
    Layer.provideMerge(McpQuota.layer),
    Layer.provideMerge(AppServicesLive),
    Layer.provide(WorkerEnv.layer(env)),
  );

/**
 * One user's MCP endpoint. The sessionful MCP revisions keep their sessions in server memory,
 * so every request of a user reaches the same instance (the Worker routes by the token's
 * subject) and the long-lived `McpServer` lives here rather than in a Worker isolate.
 */
export class McpDO extends DurableObject {
  readonly #handle: (
    request: Request,
    principal: Context.Context<McpPrincipal>,
  ) => Promise<Response>;
  readonly #runtime: ManagedRuntime.ManagedRuntime<McpGate, unknown>;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const memoMap = Layer.makeMemoMapUnsafe();
    const services = mcpServicesFor(env).pipe(Layer.provideMerge(SyncSchedulerLive));
    const http = McpHttpLive.pipe(
      Layer.provide(services),
      Layer.provide(HttpServer.layerServices),
      Layer.provideMerge(SyncSchedulerLive),
    );
    this.#handle = HttpRouter.toWebHandler(http, { memoMap }).handler;
    this.#runtime = ManagedRuntime.make(services, { memoMap });
  }

  fetch(request: Request): Promise<Response> {
    return this.#runtime.runPromise(
      McpGate.use((gate) =>
        gate.serve(request, (admitted, principal) =>
          this.#handle(admitted, Context.make(McpPrincipal, principal)),
        ),
      ),
    );
  }
}
