import { Cause, Option } from "effect";
import { credentialsAtom } from "@partyround/client-session";
import { GameInProgress, NotFound, Unauthorized } from "@partyround/protocol-http";
import { afterEach, describe, expect, test } from "vitest";
import { forgetGuest, saveCredentials } from "./credentials";
import {
  guestClaims,
  isGameInProgress,
  isGuest,
  isGuestTokenStale,
  isUnauthorized,
  lastGuestName,
  rememberGuestName,
} from "./guest";
import { guestToken, HOUR_SECONDS, NOW } from "./guest-token.test-support";
import { makeTestRegistry } from "./test-registry.test-support";

afterEach(() => {
  localStorage.clear();
});

describe("guest tokens on the client", () => {
  test("reads the name and expiry, including names outside ASCII", () => {
    const claims = Option.getOrThrow(guestClaims(guestToken("Зоя", HOUR_SECONDS)));
    expect(claims.name).toBe("Зоя");
    expect(claims.expiresAt).toBe(Math.floor(NOW / 1000) * 1000 + HOUR_SECONDS * 1000);
  });

  test("treats an expired or unreadable token as stale and a live one as usable", () => {
    expect(isGuestTokenStale(guestToken("Ana", HOUR_SECONDS), NOW)).toBe(false);
    expect(isGuestTokenStale(guestToken("Ana", -1), NOW)).toBe(true);
    expect(isGuestTokenStale("prg.not-json.signature", NOW)).toBe(true);
  });

  test("tells guest credentials from account ones by the token", () => {
    expect(isGuest(Option.some({ userId: "guest-1", token: guestToken("Ana", 60) }))).toBe(true);
    expect(isGuest(Option.some({ userId: "user-1", token: "session-token" }))).toBe(false);
    expect(isGuest(Option.some({ userId: "user-1", token: null }))).toBe(false);
    expect(isGuest(Option.none())).toBe(false);
  });

  test("recognises only an Unauthorized answer as a refused session", () => {
    expect(isUnauthorized(Cause.fail(new Unauthorized({ message: "Not authenticated" })))).toBe(
      true,
    );
    expect(isUnauthorized(Cause.fail(new NotFound({ message: "Room not found" })))).toBe(false);
    expect(isUnauthorized(Cause.die(new Error("offline")))).toBe(false);
  });

  test("recognises a join refused because the game is running", () => {
    const running = Cause.fail(new GameInProgress({ message: "The game has already started" }));
    expect(isGameInProgress(running)).toBe(true);
    expect(isGameInProgress(Cause.fail(new NotFound({ message: "Room not found" })))).toBe(false);
  });
});

describe("forgetting a guest", () => {
  test("clears the session but keeps the name for the join form", () => {
    const { registry } = makeTestRegistry();
    saveCredentials({ userId: "guest-1", token: guestToken("Ana", -1) }, registry);

    forgetGuest(registry);

    expect(Option.isNone(registry.get(credentialsAtom))).toBe(true);
    expect(localStorage.getItem("authToken")).toBeNull();
    expect(lastGuestName()).toBe("Ana");
  });

  test("keeps the last remembered name when the token cannot be read", () => {
    const { registry } = makeTestRegistry();
    rememberGuestName("Ben");
    saveCredentials({ userId: "guest-1", token: "prg.garbage.signature" }, registry);

    forgetGuest(registry);

    expect(lastGuestName()).toBe("Ben");
  });
});
