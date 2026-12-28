import { Cause, Exit, Option } from "effect";
import { credentialsAtom } from "@partyround/client-session";
import { Internal, Unauthorized } from "@partyround/protocol-http";
import { afterEach, describe, expect, test } from "vitest";
import { saveCredentials } from "./credentials";
import { lastGuestName } from "./guest";
import { renewGuestSession } from "./guest-renewal";
import { guestToken, HOUR_SECONDS } from "./guest-token.test-support";
import { makeTestRegistry } from "./test-registry.test-support";

const joined = { userId: "guest-1", token: guestToken("Ana", HOUR_SECONDS) };
const renewed = { userId: "guest-1", token: guestToken("Ana", 24 * HOUR_SECONDS) };

const signedInGuest = () => {
  const { registry } = makeTestRegistry();
  saveCredentials(joined, registry);
  return registry;
};

afterEach(() => {
  localStorage.clear();
});

describe("renewing a guest when they open a room", () => {
  test("stores the fresh token for the same guest", async () => {
    const registry = signedInGuest();

    const outcome = await renewGuestSession(async () => Exit.succeed(renewed), registry);

    expect(outcome).toBe("renewed");
    expect(Option.getOrThrow(registry.get(credentialsAtom))).toEqual(renewed);
    expect(localStorage.getItem("authToken")).toBe(renewed.token);
  });

  test("forgets a token the server refuses, keeping the name for the join form", async () => {
    const registry = signedInGuest();
    const refusal = Exit.failCause(Cause.fail(new Unauthorized({ message: "Not authenticated" })));

    const outcome = await renewGuestSession(async () => refusal, registry);

    expect(outcome).toBe("refused");
    expect(Option.isNone(registry.get(credentialsAtom))).toBe(true);
    expect(lastGuestName()).toBe("Ana");
  });

  test("keeps the current token when renewal fails for another reason", async () => {
    const registry = signedInGuest();
    const outage = Exit.failCause(
      Cause.fail(new Internal({ message: "Unavailable", correlationId: "c-1" })),
    );

    const outcome = await renewGuestSession(async () => outage, registry);

    expect(outcome).toBe("kept");
    expect(Option.getOrThrow(registry.get(credentialsAtom))).toEqual(joined);
  });
});
