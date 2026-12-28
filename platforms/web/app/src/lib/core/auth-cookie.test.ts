import { describe, expect, it } from "vitest";
import { getBetterAuthSessionCookie } from "./auth-cookie";

const cookies = (values: Record<string, string | undefined>) => ({
  get: (name: string) => values[name],
});

describe("getBetterAuthSessionCookie", () => {
  it("reads the default Better Auth session cookie", () => {
    expect(
      getBetterAuthSessionCookie(cookies({ "better-auth.session_token": "default-session" })),
    ).toBe("default-session");
  });

  it("reads the secure Better Auth session cookie used on HTTPS", () => {
    expect(
      getBetterAuthSessionCookie(
        cookies({ "__Secure-better-auth.session_token": "secure-session" }),
      ),
    ).toBe("secure-session");
  });
});
