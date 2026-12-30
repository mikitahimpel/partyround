import { Exit, Option } from "effect";
import { credentialsAtom } from "@partyround/client-session";
import { afterEach, describe, expect, test } from "vitest";
import { AuthFailed } from "./auth-actions";
import { saveCredentials } from "./credentials";
import { signedInAccount } from "./account-session";
import { guestToken, HOUR_SECONDS } from "./guest-token.test-support";
import { makeTestRegistry } from "./test-registry.test-support";

const account = { userId: "user-1", token: "session-token" };
const guest = { userId: "guest-1", token: guestToken("Ana", HOUR_SECONDS) };
const noSession = async () => Exit.fail(new AuthFailed({ message: "No session" }));
const cookieSession = async () => Exit.succeed(account);

afterEach(() => {
  localStorage.clear();
});

describe("finding the account a browser is signed in to", () => {
  test("uses the stored account without asking the server", async () => {
    const { registry } = makeTestRegistry();
    saveCredentials(account, registry);
    let asked = false;
    const read = async () => {
      asked = true;
      return Exit.succeed(account);
    };

    expect(await signedInAccount(read, registry)).toEqual(Option.some(account));
    expect(asked).toBe(false);
  });

  test("puts the cookie's account back in place of a guest token", async () => {
    const { registry } = makeTestRegistry();
    saveCredentials(guest, registry);

    expect(await signedInAccount(cookieSession, registry)).toEqual(Option.some(account));
    expect(registry.get(credentialsAtom)).toEqual(Option.some(account));
    expect(localStorage.getItem("authToken")).toBe(account.token);
  });

  test("leaves a real guest as they are", async () => {
    const { registry } = makeTestRegistry();
    saveCredentials(guest, registry);

    expect(await signedInAccount(noSession, registry)).toEqual(Option.none());
    expect(registry.get(credentialsAtom)).toEqual(Option.some(guest));
  });
});
