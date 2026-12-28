import * as Alchemy from "alchemy";
import * as Cloudflare from "@alchemy.run/cloudflare";
import type { McpDO, RoomDO } from "@partyround/cloudflare";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import type * as Redacted from "effect/Redacted";
import { stageMigrations } from "./src/d1-migrations.ts";
import { productionAuthConfig } from "./src/production-config.ts";

const PRODUCTION_STAGE = "production";

const IMAGES = Cloudflare.R2.Bucket("partyround-images");
const ROOM_DO = Cloudflare.Workers.DurableObject<RoomDO>("ROOM_DO");
const MCP_DO = Cloudflare.Workers.DurableObject<McpDO>("MCP_DO");

const workerSecretNames = [
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
  "BETTER_AUTH_TRUSTED_ORIGINS",
  "DIAGNOSTIC_TOKEN",
  "GOOGLE_AI_API_KEY",
  "ANTHROPIC_API_KEY",
] as const;

// Fails the stack before anything deploys when production's auth settings are missing or weak.
const checkProductionConfig = Effect.gen(function* () {
  const stage = yield* Alchemy.Stage;
  if (stage === PRODUCTION_STAGE) {
    yield* productionAuthConfig;
  }
});

const loadWorkerSecretEnv = Effect.gen(function* () {
  const env: Record<string, Redacted.Redacted<string>> = {};
  for (const name of workerSecretNames) {
    const value = yield* Config.Redacted(name).pipe(Config.option);
    if (Option.isSome(value)) {
      env[name] = value.value;
    }
  }
  return env;
});

// The D1 resource applies these on every deploy and dev run, before the Worker that binds it.
// A stack may only fail with a ConfigError, so a broken lock or unreadable file is a defect.
const declareDatabase = Effect.gen(function* () {
  const migrations = yield* stageMigrations().pipe(Effect.orDie);
  return Cloudflare.D1.Database("partyround-db", {
    name: "partyround-db",
    migrations,
  });
});

export default Alchemy.Stack(
  "partyround",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  // Alchemy resolves the paths below against the working directory: the repository root, where
  // the root package.json scripts and the deploy workflow run it.
  Effect.gen(function* () {
    yield* checkProductionConfig;
    const workerSecretEnv = yield* loadWorkerSecretEnv;
    const DB = yield* declareDatabase;
    const Api = Cloudflare.Worker("partyround-api", {
      name: "partyround-api",
      main: "./platforms/cloudflare/worker/src/worker.ts",
      compatibility: {
        date: "2024-09-23",
        flags: ["nodejs_compat", "nodejs_compat_populate_process_env"],
      },
      dev: {
        port: 1337,
        strictPort: true,
      },
      env: {
        ...workerSecretEnv,
        DB,
        IMAGES,
        ROOM_DO,
        MCP_DO,
      },
    });

    const api = yield* Api;
    const Web = Cloudflare.Website.StaticSite("partyround", {
      name: "partyround",
      command: "pnpm --filter @partyround/web build",
      outdir: "platforms/web/app/.cloudflare/output/v1/workers/default/assets",
      main: "./platforms/web/app/worker.ts",
      compatibility: {
        date: "2024-09-23",
        flags: ["nodejs_compat"],
      },
      assets: {
        runWorkerFirst: true,
      },
      dev: {
        command:
          "pnpm --filter @partyround/web exec vp dev --host localhost --port 5173 --strictPort",
        env: {
          PARTYROUND_API_ORIGIN: "http://localhost:1337",
        },
        url: "http://localhost:5173/",
      },
    });
    const web = yield* Web;
    yield* web.bind`${api}`({
      bindings: [
        {
          type: "service",
          name: "API_WORKER",
          service: api.workerName,
        },
      ],
    });

    return {
      url: web.url,
      apiUrl: api.url,
    };
  }),
);
