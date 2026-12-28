import { Effect, Layer, Option, Redacted } from "effect";
import { builtInDeck } from "@partyround/game-signal";
import type { Room } from "@partyround/schema";
import { AuthService } from "../lib/modules/auth";
import { AiGateway, type AiOperations } from "../lib/modules/game";
import {
  Admission,
  AiQuota,
  RoomGateway,
  RoomNotFoundError,
  RoomService,
} from "../lib/modules/room";
import { ConnectedAppsService } from "../lib/modules/oauth";
import { UserService } from "../lib/modules/user";
import { AuthConfig } from "../lib/runtime/config";
import { lobbyRoom, sampleQuestion, sessionUsers } from "./fixtures";

export const DIAGNOSTIC_TOKEN = "diagnostic-token";
const SESSION_COOKIE = /session=([^;]+)/;

const userFromCookie = (headers: Headers) => {
  const userId = SESSION_COOKIE.exec(headers.get("cookie") ?? "")?.[1];
  return sessionUsers.find((user) => user.id === userId) ?? null;
};

export const fakeAuthService = (overrides: Partial<AuthService["Service"]> = {}) =>
  Layer.succeed(AuthService, {
    handler: async () => Response.json({ ok: true }),
    getSession: (headers) => {
      const user = userFromCookie(headers);
      return Effect.succeed(user ? { user } : null);
    },
    createGuestSession: () => Effect.succeed({ userId: "guest-1", token: "guest-token" }),
    ...overrides,
  });

export const fakeRoomService = (rooms: ReadonlyArray<Room> = [lobbyRoom]) => {
  const findRoom = (code: string) => {
    const room = rooms.find((candidate) => candidate.code === code);
    return room ? Effect.succeed(room) : Effect.fail(new RoomNotFoundError({ code }));
  };
  return Layer.succeed(RoomService, {
    create: (input) => Effect.succeed({ ...lobbyRoom, ...input, code: "NEW123" }),
    getByCode: findRoom,
    listByUser: (userId) => Effect.succeed(rooms.filter((room) => room.createdBy === userId)),
    update: (code, changes) => Effect.map(findRoom(code), (room) => ({ ...room, ...changes })),
  });
};

export const fakeUserService = () =>
  Layer.succeed(UserService, {
    getByIds: (ids) => Effect.succeed(sessionUsers.filter((user) => ids.includes(user.id))),
  });

export const fakeRoomGateway = (overrides: Partial<RoomGateway["Service"]> = {}) =>
  Layer.succeed(RoomGateway, {
    admission: () => Effect.succeed(Admission.Admitted()),
    revokeDisplay: () => Effect.void,
    loadPack: () => Effect.void,
    switchGame: () => Effect.void,
    ...overrides,
  });

export const fakeAiOperations = (overrides: Partial<AiOperations> = {}): AiOperations => ({
  suggestRoles: () => Effect.succeed(["Albert Einstein"]),
  draftQuiz: () => Effect.succeed({ questions: [sampleQuestion] }),
  chat: () => Effect.succeed({ reply: "Done" }),
  generateSignalDeck: ({ locale }) => Effect.succeed({ ...builtInDeck(locale), id: "ai:test" }),
  ...overrides,
});

export const fakeAiGateway = (operations: Option.Option<AiOperations>) =>
  Layer.succeed(AiGateway, { operations });

export const fakeAiQuota = (overrides: Partial<AiQuota["Service"]> = {}) =>
  Layer.succeed(AiQuota, { consume: () => Effect.void, ...overrides });

export const fakeAuthConfig = () =>
  Layer.succeed(AuthConfig, {
    secret: Option.none(),
    baseUrl: Option.none(),
    trustedOrigins: [],
    diagnosticToken: Option.some(Redacted.make(DIAGNOSTIC_TOKEN)),
  });

export const fakeConnectedApps = (overrides: Partial<ConnectedAppsService["Service"]> = {}) =>
  Layer.succeed(ConnectedAppsService, {
    list: () => Effect.succeed([]),
    revoke: () => Effect.succeed(undefined),
    isConnected: () => Effect.succeed(true),
    ...overrides,
  });
