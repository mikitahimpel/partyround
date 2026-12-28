import { Effect, Layer } from "effect";
import { sessionUsers } from "@partyround/server-room-contract/testing";
import { AuthService } from "../auth-service";
import { ConnectedAppsService } from "../oauth/connected-apps-service";
import { UserService } from "../user/user-service";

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

export const fakeUserService = () =>
  Layer.succeed(UserService, {
    getByIds: (ids) => Effect.succeed(sessionUsers.filter((user) => ids.includes(user.id))),
  });

export const fakeConnectedApps = (overrides: Partial<ConnectedAppsService["Service"]> = {}) =>
  Layer.succeed(ConnectedAppsService, {
    list: () => Effect.succeed([]),
    revoke: () => Effect.succeed(undefined),
    isConnected: () => Effect.succeed(true),
    ...overrides,
  });
