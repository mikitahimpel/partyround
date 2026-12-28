import * as Alchemy from "alchemy";
import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import type { McpDO } from "./platforms/cloudflare/worker/src/mcp-do";
import type { RoomDO } from "./platforms/cloudflare/worker/src/room-do";
import { validateProductionAuthConfig } from "./scripts/deploy/production-config.ts";

const DB = Cloudflare.D1.Database("partyround-db", {
  name: "partyround-db",
});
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

const loadWorkerSecretEnv = Effect.gen(function* () {
  const stage = yield* Alchemy.Stage;
  const env: Record<string, Redacted.Redacted<string>> = {};
  for (const name of workerSecretNames) {
    const value = yield* Config.Redacted(name).pipe(Effect.orElseSucceed(() => undefined));
    if (value !== undefined) {
      env[name] = value;
    }
  }

  if (stage === "production") {
    validateProductionAuthConfig({
      BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET
        ? Redacted.value(env.BETTER_AUTH_SECRET)
        : undefined,
      BETTER_AUTH_URL: env.BETTER_AUTH_URL ? Redacted.value(env.BETTER_AUTH_URL) : undefined,
    });
  }

  return env;
});

export default Alchemy.Stack(
  "partyround",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const workerSecretEnv = yield* loadWorkerSecretEnv;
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
