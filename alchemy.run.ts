import * as Alchemy from "alchemy";
import * as Cloudflare from "alchemy/Cloudflare";
import * as Effect from "effect/Effect";
import type { RoomDO } from "./apps/server/src/room-do";

const DB = Cloudflare.D1Database("partyround-db");
const IMAGES = Cloudflare.R2Bucket("partyround-images");
const ROOM_DO = Cloudflare.DurableObjectNamespace<RoomDO>("ROOM_DO", {
  className: "RoomDO",
});

const Web = Cloudflare.StaticSite("partyround", {
  command: "pnpm --filter @partyround/web build",
  outdir: "apps/web/.svelte-kit/cloudflare",
  main: "./apps/web/worker.ts",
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
    const web = yield* Web;

    return {
      url: web.url,
    };
  }),
);
