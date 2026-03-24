import alchemy from "alchemy";
import {
  SvelteKit,
  D1Database,
  R2Bucket,
  DurableObjectNamespace,
} from "alchemy/cloudflare";

const app = await alchemy("party-games", {
  phase: process.argv.includes("--destroy") ? "destroy" : "up",
});

const db = await D1Database("party-games-db");
const images = await R2Bucket("party-games-images");

await SvelteKit("party-games", {
  cwd: "./apps/web",
  bindings: {
    DB: db,
    IMAGES: images,
    ROOM_DO: DurableObjectNamespace("room-do", { className: "RoomDO" }),
  },
});

await app.finalize();
