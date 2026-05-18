import * as Alchemy from "alchemy";
import * as Cloudflare from "alchemy/Cloudflare";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import type { RoomDO } from "./apps/server/src/room-do";

const DB = Cloudflare.D1Database("partyround-db", {
  name: "partyround-db",
});
const IMAGES = Cloudflare.R2Bucket("partyround-images");
const ROOM_DO = Cloudflare.DurableObjectNamespace<RoomDO>("ROOM_DO", {
  className: "RoomDO",
});

const workerSecretEnv = Object.fromEntries(
  [
    "BETTER_AUTH_SECRET",
    "BETTER_AUTH_URL",
    "BETTER_AUTH_TRUSTED_ORIGINS",
    "DIAGNOSTIC_TOKEN",
    "GOOGLE_AI_API_KEY",
    "ANTHROPIC_API_KEY",
  ].flatMap((name) => {
    const value = process.env[name];
    return value ? [[name, Redacted.make(value)]] : [];
  }),
);

const Api = Cloudflare.Worker("partyround-api", {
  name: "partyround-api",
  main: "./apps/server/src/worker.ts",
  url: true,
  env: workerSecretEnv,
  compatibility: {
    date: "2024-09-23",
    flags: ["nodejs_compat", "nodejs_compat_populate_process_env"],
  },
  bindings: {
    DB,
    IMAGES,
    ROOM_DO,
  },
});

const Web = Cloudflare.StaticSite("partyround", {
  name: "partyround",
  command: "pnpm --filter @partyround/web build",
  outdir: "apps/web/.svelte-kit/cloudflare",
  main: "./apps/web/worker.ts",
  url: true,
  compatibility: {
    date: "2024-09-23",
    flags: ["nodejs_compat"],
  },
  assetsConfig: {
    runWorkerFirst: true,
  },
});

export default Alchemy.Stack(
  "partyround",
  {
    providers: Cloudflare.providers(),
    state: Alchemy.localState(),
  },
  Effect.gen(function* () {
    const api = yield* Api;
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
