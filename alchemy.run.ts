import { Worker, D1Database, R2Bucket } from "alchemy/cloudflare";

const db = await D1Database("party-games-db");
const images = await R2Bucket("party-games-images");

const _app = await Worker("party-games", {
  entry: "./apps/server/src/worker.ts",
  bindings: { DB: db, IMAGES: images },
  durableObjects: { ROOM_DO: { className: "RoomDO" } },
});
