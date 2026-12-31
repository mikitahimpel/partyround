import { Option } from "effect";
import { cookieFallbackAtom, credentialsAtom } from "@partyround/client-session";
import { afterEach, describe, expect, test } from "vitest";
import { startClientSession } from "./credentials";
import { guestToken, HOUR_SECONDS } from "./guest-token.test-support";
import { makeTestRegistry } from "./test-registry.test-support";

afterEach(() => {
  localStorage.clear();
});

const started = () => {
  localStorage.setItem("userId", "ana");
  localStorage.setItem("authToken", "stale-session-token");
  const { registry } = makeTestRegistry();
  startClientSession(registry);
  return registry;
};

describe("the browser's stored credentials", () => {
  test("lose a token the API client dropped, keeping the account", () => {
    const registry = started();

    registry.set(credentialsAtom, Option.some({ userId: "ana", token: null }));

    expect(localStorage.getItem("userId")).toBe("ana");
    expect(localStorage.getItem("authToken")).toBeNull();
  });

  test("are cleared when the session ended", () => {
    const registry = started();

    registry.set(credentialsAtom, Option.none());

    expect(localStorage.getItem("userId")).toBeNull();
    expect(localStorage.getItem("authToken")).toBeNull();
  });

  test("let the cookie stand in for an account's token, never a guest's", () => {
    const registry = started();
    const covers = Option.getOrThrow(registry.get(cookieFallbackAtom));

    expect(covers("stale-session-token")).toBe(true);
    expect(covers(guestToken("Ana", HOUR_SECONDS))).toBe(false);
  });
});
