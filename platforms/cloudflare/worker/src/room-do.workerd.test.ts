import { Effect, Exit, Scope } from "effect";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { localWorker } from "./test-support/local-worker";

// The API Worker running in workerd, as `wrangler dev --local` runs it: local D1 with the
// repository's migrations, the real room Durable Object, real WebSockets. It covers what the
// HTTP harness cannot: the room DO recording the room its host opened.

// Booting workerd and bundling the Worker takes a while on a cold machine.
const BOOT_TIMEOUT_MS = 180_000;
// The room DO records the host as the socket opens; the TV app polls every 5 s, the test faster.
const FOLLOW_DEADLINE_MS = 10_000;
// How long a TV is watched to show it stays put: well past the moment a host's arrival lands.
const STAY_WINDOW_MS = 2_000;
const POLL_MS = 250;
const TEST_TIMEOUT_MS = 20_000;

let scope: Scope.Closeable | undefined;
let origin = "";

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
  const opened = await Effect.runPromise(Scope.make());
  scope = opened;
  const worker = await Effect.runPromise(localWorker.pipe(Scope.provide(opened)));
  origin = worker.origin;
}, BOOT_TIMEOUT_MS);

afterAll(async () => {
  if (scope) await Effect.runPromise(Scope.close(scope, Exit.void));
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
