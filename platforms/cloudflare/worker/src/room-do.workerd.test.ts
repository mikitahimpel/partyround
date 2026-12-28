/// <reference types="node" />
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { unstable_startWorker } from "wrangler";

// The API Worker running in workerd, as `wrangler dev --local` runs it: local D1 with the
// repository's migrations, the real room Durable Object, real WebSockets. It covers what the
// HTTP harness cannot: the room DO recording the room its host opened.

const WORKER_ENTRY = fileURLToPath(new URL("./worker.ts", import.meta.url));
const MIGRATIONS = fileURLToPath(
  new URL("../../../../server/db/src/migrations/d1", import.meta.url),
);
// The package exports only its API; its CLI sits next to the API bundle.
const WRANGLER_CLI = join(
  dirname(createRequire(import.meta.url).resolve("wrangler")),
  "..",
  "bin",
  "wrangler.js",
);
// Booting workerd and bundling the Worker takes a while on a cold machine.
const BOOT_TIMEOUT_MS = 180_000;
// The room DO records the host as the socket opens; the TV app polls every 5 s, the test faster.
const FOLLOW_DEADLINE_MS = 10_000;
// How long a TV is watched to show it stays put: well past the moment a host's arrival lands.
const STAY_WINDOW_MS = 2_000;
const POLL_MS = 250;
const TEST_TIMEOUT_MS = 20_000;

const freePort = () =>
  new Promise<number>((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      server.close(() => resolve(port));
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
    BETTER_AUTH_SECRET: "test-secret-that-is-at-least-thirty-two-characters",
    BETTER_AUTH_URL: origin,
    BETTER_AUTH_TRUSTED_ORIGINS: origin,
  },
});

type Worker = Awaited<ReturnType<typeof unstable_startWorker>>;

let worker: Worker;
let origin = "";
let stateDir = "";

const call = async (path: string, init: { method?: string; body?: unknown; headers?: object }) => {
  const response = await fetch(`${origin}${path}`, {
    method: init.method ?? "GET",
    headers: { "content-type": "application/json", origin, ...init.headers },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${init.method ?? "GET"} ${path}: ${response.status} ${text}`);
  return text.length === 0 ? null : JSON.parse(text);
};

const signUpHost = async () => {
  const email = `host-${crypto.randomUUID()}@example.test`;
  const body = { email, password: "test-password-123", name: "Test Host" };
  const signedUp = await call("/auth/sign-up/email", { method: "POST", body });
  const auth = { authorization: `Bearer ${signedUp.token}` };
  const me = await call("/users/me", { headers: auth });
  return { auth, token: signedUp.token as string, userId: me.id as string };
};

const linkTv = async (host: { auth: object }) => {
  const tv = await call("/displays", { method: "POST" });
  const asTv = { "x-display-token": tv.token };
  const link = await call(`/displays/${tv.displayId}/link`, { method: "POST", headers: asTv });
  await call("/display-links", { method: "POST", body: { code: link.code }, headers: host.auth });
  const pairing = () => call(`/displays/${tv.displayId}`, { headers: asTv });
  return { pairing };
};

const createRoom = (host: { auth: object }) =>
  call("/rooms", {
    method: "POST",
    body: { name: "Follow me", mode: "quiz", settings: { maxPlayers: 4, teamMode: "ffa" } },
    headers: host.auth,
  });

// Dials the room's player socket, as the web app's room page does, and waits for the first frame.
const dialRoom = async (roomCode: string, userId: string, token: string) => {
  const url = new URL(`/ws/room/${roomCode}`, origin.replace("http", "ws"));
  url.searchParams.set("userId", userId);
  url.searchParams.set("mode", "quiz");
  url.searchParams.set("token", token);
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.addEventListener("message", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  return socket;
};

// Polls the TV's pairing until `done` holds or `windowMs` passes; returns the last answer.
const pairingWithin = async (
  pairing: () => Promise<{ _tag: string }>,
  done: (state: { _tag: string; roomCode?: string }) => boolean,
  windowMs: number,
) => {
  const deadline = Date.now() + windowMs;
  let state = await pairing();
  while (!done(state) && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    state = await pairing();
  }
  return state;
};

beforeAll(async () => {
  const port = await freePort();
  origin = `http://localhost:${port}`;
  stateDir = mkdtempSync(join(tmpdir(), "partyround-workerd-"));
  const configPath = join(stateDir, "wrangler.json");
  writeFileSync(configPath, JSON.stringify(configFor(origin)));
  const persist = join(stateDir, "state");
  execFileSync(
    process.execPath,
    [
      WRANGLER_CLI,
      "d1",
      "migrations",
      "apply",
      "DB",
      "--local",
      "--config",
      configPath,
      "--persist-to",
      persist,
    ],
    { stdio: "ignore", env: { ...process.env, CI: "1" } },
  );
  worker = await unstable_startWorker({
    config: configPath,
    dev: {
      persist,
      server: { hostname: "localhost", port },
      inspector: false,
      logLevel: "error",
    },
  });
  await worker.ready;
}, BOOT_TIMEOUT_MS);

afterAll(async () => {
  await worker?.dispose();
  if (stateDir) rmSync(stateDir, { recursive: true, force: true });
});

describe("room Durable Object in workerd", () => {
  it(
    "moves a linked TV to the room its host opens",
    async () => {
      const host = await signUpHost();
      const tv = await linkTv(host);
      expect(await tv.pairing()).toMatchObject({ _tag: "Linked" });
      const room = await createRoom(host);
      const socket = await dialRoom(room.code, host.userId, host.token);
      const followed = (state: { _tag: string; roomCode?: string }) =>
        state._tag === "Paired" && state.roomCode === room.code;
      expect(await pairingWithin(tv.pairing, followed, FOLLOW_DEADLINE_MS)).toMatchObject({
        _tag: "Paired",
        roomCode: room.code,
      });
      socket.close();
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "does not count the creator playing under the guest identity join hands out",
    async () => {
      const host = await signUpHost();
      const tv = await linkTv(host);
      const room = await createRoom(host);
      const guest = await call(`/rooms/${room.code}/join`, { method: "POST", body: {} });
      const socket = await dialRoom(room.code, guest.userId, guest.token);
      const moved = (state: { _tag: string }) => state._tag !== "Linked";
      expect(await pairingWithin(tv.pairing, moved, STAY_WINDOW_MS)).toMatchObject({
        _tag: "Linked",
      });
      socket.close();
    },
    TEST_TIMEOUT_MS,
  );
});
