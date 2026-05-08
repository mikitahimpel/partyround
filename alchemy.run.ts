import * as fs from "node:fs";
import * as path from "node:path";
import * as Alchemy from "alchemy";
import * as Cloudflare from "alchemy/Cloudflare";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import type { RoomDO } from "./apps/server/src/room-do";

const d1MigrationsDir = "packages/server/db/src/migrations/d1";
const d1MigrationFiles = fs
  .readdirSync(d1MigrationsDir)
  .filter((file) => file.endsWith(".sql"))
  .sort()
  .map((file) => path.join(d1MigrationsDir, file));

const DB = Cloudflare.D1Database("partyround-db", {
  importFiles: d1MigrationFiles,
});
const IMAGES = Cloudflare.R2Bucket("partyround-images");
const ROOM_DO = Cloudflare.DurableObjectNamespace<RoomDO>("ROOM_DO", {
  className: "RoomDO",
});

const workerSecretEnv = Object.fromEntries(
  ["BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "GOOGLE_AI_API_KEY", "ANTHROPIC_API_KEY"].flatMap(
    (name) => {
      const value = process.env[name];
      return value ? [[name, Redacted.make(value)]] : [];
    },
  ),
);

const Web = Cloudflare.StaticSite("partyround", {
  command: "pnpm --filter @partyround/web build",
  outdir: "apps/web/.svelte-kit/cloudflare",
  main: "./apps/web/worker.ts",
  env: workerSecretEnv,
  compatibility: {
    date: "2024-09-23",
    flags: ["nodejs_compat"],
  },
  assetsConfig: {
    runWorkerFirst: true,
  },
  bindings: {
    DB,
    IMAGES,
    ROOM_DO,
  },
});

export default Alchemy.Stack(
  "partyround",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    yield* DB;
    const web = yield* Web;

    return {
      url: web.url,
    };
  }),
);
