import alchemy from "alchemy";
import {
  D1Database,
  DurableObjectNamespace,
  R2Bucket,
  SvelteKit,
  Worker,
} from "alchemy/cloudflare";
import type { RoomDO } from "./apps/server/src/room-do";

const app = await alchemy("partyround", {
  password: process.env.ALCHEMY_PASSWORD,
});

const db = await D1Database("partyround-db", {
  name: "partyround-db",
  adopt: true,
});

const images = await R2Bucket("partyround-images", {
  adopt: true,
});

const roomDo = DurableObjectNamespace<RoomDO>("ROOM_DO", {
  className: "RoomDO",
});

const api = await Worker("partyround-api", {
  name: "partyround-api",
  entrypoint: "./apps/server/src/worker.ts",
  url: true,
  adopt: true,
  compatibilityDate: "2024-09-23",
  compatibilityFlags: ["nodejs_compat", "nodejs_compat_populate_process_env"],
  bindings: {
    DB: db,
    IMAGES: images,
    ROOM_DO: roomDo,
    BETTER_AUTH_SECRET: alchemy.secret(process.env.BETTER_AUTH_SECRET),
    BETTER_AUTH_URL: alchemy.secret(process.env.BETTER_AUTH_URL),
    BETTER_AUTH_TRUSTED_ORIGINS: alchemy.secret(process.env.BETTER_AUTH_TRUSTED_ORIGINS),
    DIAGNOSTIC_TOKEN: alchemy.secret(process.env.DIAGNOSTIC_TOKEN),
    GOOGLE_AI_API_KEY: alchemy.secret(process.env.GOOGLE_AI_API_KEY),
    ANTHROPIC_API_KEY: alchemy.secret(process.env.ANTHROPIC_API_KEY),
  },
});

const web = await SvelteKit("partyround", {
  name: "partyround",
  cwd: "./apps/web",
  adopt: true,
  compatibilityDate: "2024-09-23",
  bindings: {
    API_WORKER: api,
  },
  assets: {
    directory: ".svelte-kit/cloudflare",
    run_worker_first: true,
  },
});

console.log({
  url: web.url,
  apiUrl: api.url,
});

await app.finalize();
