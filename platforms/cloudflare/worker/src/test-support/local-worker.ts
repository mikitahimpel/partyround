/// <reference types="node" />
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem, Path, Schema } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import { unstable_startWorker } from "wrangler";

// The API Worker running in workerd, as `wrangler dev --local` runs it: local D1 with the
// repository's migrations, the real room Durable Object, real WebSockets.

const WORKER_ENTRY = fileURLToPath(new URL("../worker.ts", import.meta.url));
const MIGRATIONS = fileURLToPath(
  new URL("../../../../../server/db/src/migrations/d1", import.meta.url),
);
const BETTER_AUTH_SECRET = "test-secret-that-is-at-least-thirty-two-characters";

export class LocalWorkerFailed extends Schema.TaggedError<LocalWorkerFailed>()(
  "LocalWorkerFailed",
  { message: Schema.String },
) {}

export interface LocalWorker {
  /** Where the Worker answers, `http://localhost:<port>`; the web app's API origin. */
  readonly origin: string;
}

const failed = (message: string) => new LocalWorkerFailed({ message });

// The package exports only its API; its CLI sits next to the API bundle.
const wranglerCli = Effect.gen(function* () {
  const path = yield* Path.Path;
  const api = createRequire(import.meta.url).resolve("wrangler");
  return path.join(path.dirname(api), "..", "bin", "wrangler.js");
});

const freePort = Effect.callback<number, LocalWorkerFailed>((resume) => {
  const server = createServer();
  server.once("error", (error) => resume(Effect.fail(failed(`No free port: ${error.message}`))));
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    const port = typeof address === "object" && address !== null ? address.port : 0;
    server.close(() => resume(Effect.succeed(port)));
  });
});

const configFor = (origin: string) => ({
  name: "partyround-api-test",
  main: WORKER_ENTRY,
  compatibility_date: "2024-09-23",
  compatibility_flags: ["nodejs_compat", "nodejs_compat_populate_process_env"],
  d1_databases: [
    { binding: "DB", database_name: "test", database_id: "test", migrations_dir: MIGRATIONS },
  ],
  r2_buckets: [{ binding: "IMAGES", bucket_name: "test-images" }],
  durable_objects: {
    bindings: [
      { name: "ROOM_DO", class_name: "RoomDO" },
      { name: "MCP_DO", class_name: "McpDO" },
    ],
  },
  migrations: [{ tag: "v1", new_sqlite_classes: ["RoomDO", "McpDO"] }],
  vars: {
    BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: origin,
    BETTER_AUTH_TRUSTED_ORIGINS: origin,
  },
});

const applyMigrations = Effect.fn("LocalWorker.applyMigrations")(function* (
  configPath: string,
  persist: string,
) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const cli = yield* wranglerCli;
  const args = ["d1", "migrations", "apply", "DB", "--local"];
  const command = ChildProcess.make(
    process.execPath,
    [cli, ...args, "--config", configPath, "--persist-to", persist],
    { env: { CI: "1" }, extendEnv: true },
  );
  const exitCode = yield* spawner
    .exitCode(command)
    .pipe(Effect.mapError((error) => failed(`wrangler could not run: ${error.message}`)));
  if (exitCode !== 0) return yield* failed(`Applying the D1 migrations exited with ${exitCode}`);
});

const startWorker = (configPath: string, persist: string, port: number) =>
  Effect.acquireRelease(
    Effect.tryPromise({
      try: async () => {
        const worker = await unstable_startWorker({
          config: configPath,
          dev: {
            persist,
            server: { hostname: "localhost", port },
            inspector: false,
            logLevel: "error",
          },
        });
        await worker.ready;
        return worker;
      },
      catch: (error) => failed(`workerd did not start: ${String(error)}`),
    }),
    (worker) => Effect.promise(() => worker.dispose()),
  );

/** Boots the Worker for the life of the scope; closing the scope stops it and wipes its state. */
export const localWorker = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const port = yield* freePort;
  const origin = `http://localhost:${port}`;
  const stateDir = yield* fs.makeTempDirectoryScoped({ prefix: "partyround-workerd-" });
  const configPath = path.join(stateDir, "wrangler.json");
  const persist = path.join(stateDir, "state");
  yield* fs.writeFileString(configPath, JSON.stringify(configFor(origin)));
  yield* applyMigrations(configPath, persist);
  yield* startWorker(configPath, persist, port);
  return { origin } satisfies LocalWorker;
}).pipe(
  Effect.catchTag("PlatformError", (error) => Effect.fail(failed(error.message))),
  Effect.provide(NodeServices.layer),
  Effect.withSpan("LocalWorker.boot"),
);
