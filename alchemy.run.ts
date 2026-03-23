import alchemy from "alchemy";
import { Worker, D1Database, R2Bucket } from "alchemy/cloudflare";

const app = await alchemy("party-games", {
  phase: process.argv.includes("--destroy") ? "destroy" : "up",
});

const db = await D1Database("party-games-db");
const images = await R2Bucket("party-games-images");

const _app = await Worker("party-games", {
  entrypoint: "./apps/server/src/worker.ts",
  bindings: { DB: db, IMAGES: images },
  durableObjects: { ROOM_DO: { className: "RoomDO" } },
  compatibilityFlags: ["nodejs_compat"],
});

await app.finalize();
