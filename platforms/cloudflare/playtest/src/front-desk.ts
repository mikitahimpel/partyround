import { Context, Effect, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { HttpApiClient } from "effect/http-api";
import { DisplayKey, RoomKey } from "@partyround/client-session";
import { PartyRoundApi } from "@partyround/protocol";
import type { CreatePackPayload, GameNightDraft } from "@partyround/protocol-library";
import type { CreateRoomPayload } from "@partyround/protocol-room";
import type { GameModeId, Room } from "@partyround/schema";
import { during, failWith } from "./playtest-failed";

/**
 * Where the table plays: the API the web app calls (`apiUrl`, the Worker itself locally,
 * `<site>/api` in production) and the site's origin, which better-auth checks on sign-in.
 */
export interface Target {
  readonly apiUrl: string;
  readonly webOrigin: string;
}

export class PlaytestTarget extends Context.Service<PlaytestTarget, Target>()("PlaytestTarget") {}

/** Someone the server knows: a host's account or a guest's token. */
export interface Account {
  readonly userId: string;
  readonly name: string;
  readonly token: string;
}

const SignedIn = Schema.Struct({ token: Schema.String });

// better-auth lives beside PartyRoundApi under /auth, so its two calls are plain requests.
const postAuth = Effect.fn("FrontDesk.postAuth")(function* (path: string, body: object) {
  const target = yield* PlaytestTarget;
  const client = HttpClient.filterStatusOk(yield* HttpClient.HttpClient);
  const request = HttpClientRequest.post(`${target.apiUrl}/auth${path}`).pipe(
    HttpClientRequest.setHeader("origin", target.webOrigin),
    HttpClientRequest.bodyJsonUnsafe(body),
  );
  const response = yield* client.execute(request);
  const signedIn = yield* HttpClientResponse.schemaBodyJson(SignedIn)(response);
  return signedIn.token;
});

/** A browser's sign-in: the bearer token the web stores and the session cookie set beside it. */
export interface BrowserSession {
  readonly token: string;
  readonly cookie: string;
}

// The `name=value` pairs of every Set-Cookie, as a browser would send them back.
const cookieOf = (response: HttpClientResponse.HttpClientResponse) =>
  (response.headers["set-cookie"] ?? "")
    .split(/,(?=\s*[^;,=\s]+=)/)
    .map((cookie) => cookie.split(";")[0]?.trim() ?? "")
    .filter((pair) => pair.length > 0)
    .join("; ");

/** Signs in as a browser does, keeping the session cookie better-auth sets. */
export const signInBrowser = Effect.fn("FrontDesk.signInBrowser")(function* (
  email: string,
  password: string,
) {
  const target = yield* PlaytestTarget;
  const client = HttpClient.filterStatusOk(yield* HttpClient.HttpClient);
  const request = HttpClientRequest.post(`${target.apiUrl}/auth/sign-in/email`).pipe(
    HttpClientRequest.setHeader("origin", target.webOrigin),
    HttpClientRequest.bodyJsonUnsafe({ email, password }),
  );
  const response = yield* client.execute(request);
  const signedIn = yield* HttpClientResponse.schemaBodyJson(SignedIn)(response);
  return { token: signedIn.token, cookie: cookieOf(response) } satisfies BrowserSession;
});

/** Signs a session out, which revokes its token and its cookie on the server. */
export const signOutSession = Effect.fn("FrontDesk.signOutSession")(function* (
  session: BrowserSession,
) {
  const target = yield* PlaytestTarget;
  const client = HttpClient.filterStatusOk(yield* HttpClient.HttpClient);
  const request = HttpClientRequest.post(`${target.apiUrl}/auth/sign-out`).pipe(
    HttpClientRequest.setHeader("origin", target.webOrigin),
    HttpClientRequest.setHeader("cookie", session.cookie),
    HttpClientRequest.bearerToken(session.token),
    HttpClientRequest.bodyJsonUnsafe({}),
  );
  yield* client.execute(request);
});

/** The PartyRound API as the web app calls it, signed in as `token` when there is one. */
export const apiAs = (token: string | null) =>
  Effect.gen(function* () {
    const target = yield* PlaytestTarget;
    return yield* HttpApiClient.make(PartyRoundApi, {
      baseUrl: target.apiUrl,
      transformClient: (client) =>
        token === null
          ? client
          : client.pipe(HttpClient.mapRequest(HttpClientRequest.bearerToken(token))),
    });
  });

const accountOf = Effect.fn("FrontDesk.accountOf")(function* (token: string) {
  const api = yield* apiAs(token);
  const user = yield* api.session.currentUser();
  return { userId: user.id, name: user.name, token } satisfies Account;
});

/** A fresh host account, as someone signing up on the site makes one. */
export const signUpHost = (
  name: string,
  credentials: { readonly email: string; readonly password: string } = {
    email: `playtest-${crypto.randomUUID()}@example.test`,
    password: crypto.randomUUID(),
  },
) =>
  Effect.gen(function* () {
    const { email, password } = credentials;
    const token = yield* postAuth("/sign-up/email", { email, password, name });
    return yield* accountOf(token);
  }).pipe(during(`signing up host ${name}`));

/** An existing host account, signed in with its email and password. */
export const signInHost = (email: string, password: string) =>
  Effect.gen(function* () {
    const token = yield* postAuth("/sign-in/email", { email, password });
    return yield* accountOf(token);
  }).pipe(during("signing in the host"));

export const openRoom = (host: Account, payload: CreateRoomPayload) =>
  apiAs(host.token).pipe(
    Effect.flatMap((api) => api.rooms.create({ payload })),
    during(`opening a ${payload.mode} room`),
  );

/** A guest joins by the room's code, as the join page does, and gets a token of their own. */
export const joinAsGuest = (roomCode: string, displayName: string) =>
  apiAs(null).pipe(
    Effect.flatMap((api) =>
      api.rooms.join({ params: { code: roomCode }, payload: { displayName } }),
    ),
    Effect.map((joined): Account => ({
      userId: joined.userId,
      name: displayName,
      token: joined.token,
    })),
    during(`${displayName} joining room ${roomCode}`),
  );

export const keyFor = (roomCode: string, mode: GameModeId, account: Account) =>
  new RoomKey({ roomCode, mode, playerId: account.userId, token: account.token });

export const createPack = (host: Account, payload: CreatePackPayload) =>
  apiAs(host.token).pipe(
    Effect.flatMap((api) => api.library.createPack({ payload })),
    during(`creating the pack "${payload.title}"`),
  );

export const deletePack = (host: Account, packId: string) =>
  apiAs(host.token).pipe(
    Effect.flatMap((api) => api.library.deletePack({ params: { id: packId } })),
    during(`deleting pack ${packId}`),
  );

export const loadPack = (host: Account, roomCode: string, packId: string) =>
  apiAs(host.token).pipe(
    Effect.flatMap((api) =>
      api.library.loadPack({ params: { code: roomCode }, payload: { packId } }),
    ),
    during(`loading pack ${packId} into room ${roomCode}`),
  );

/** Starts a game night: the server opens its room with the first round's pack waiting. */
export const startNight = (host: Account, draft: GameNightDraft) =>
  Effect.gen(function* () {
    const api = yield* apiAs(host.token);
    const night = yield* api.library.createNight({ payload: draft });
    return yield* api.library.startNight({ params: { id: night.id } });
  }).pipe(during(`starting the game night "${draft.title}"`));

/** A TV shows its pairing code and the host types it in; the TV may then watch the room. */
export const pairDisplay = (host: Account, roomCode: string) =>
  Effect.gen(function* () {
    const tv = yield* apiAs(null);
    const registration = yield* tv.displays.register();
    const api = yield* apiAs(host.token);
    const pairingCode = registration.pairing.code;
    yield* api.displays.pair({ params: { code: roomCode }, payload: { pairingCode } });
    return new DisplayKey({
      roomCode,
      displayId: registration.displayId,
      token: registration.token,
    });
  }).pipe(during(`pairing a TV with room ${roomCode}`));

/** Puts the room away, as the host's archive does; rooms are never deleted. */
export const archiveRoom = (host: Account, roomCode: string) =>
  apiAs(host.token).pipe(
    Effect.flatMap((api) =>
      api.rooms.update({ params: { code: roomCode }, payload: { status: "archived" } }),
    ),
    during(`archiving room ${roomCode}`),
  );

// The room saves its status in the background after a phase changes; the list catches up
// within a moment.
const SAVED_STATUS_ATTEMPTS = 40;
const SAVED_STATUS_PAUSE = "100 millis";

/** Waits until the host's room list says the room is in this state, as the dashboard reads it. */
export const savedStatusBecomes = (host: Account, roomCode: string, status: Room["status"]) =>
  Effect.gen(function* () {
    const api = yield* apiAs(host.token);
    for (let attempt = 0; attempt < SAVED_STATUS_ATTEMPTS; attempt += 1) {
      const rooms = yield* api.rooms.list();
      const saved = rooms.find((room) => room.code === roomCode)?.status;
      if (saved === status) return;
      yield* Effect.sleep(SAVED_STATUS_PAUSE);
    }
    return yield* failWith(`room ${roomCode} never listed as ${status}`);
  }).pipe(during(`waiting for room ${roomCode} to list as ${status}`));
