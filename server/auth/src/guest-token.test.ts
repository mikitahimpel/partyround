import { describe, expect, it } from "vitest";
import { createGuestToken, verifyGuestToken } from "./guest-token";

const SECRET = "test-auth-secret-at-least-16-characters";

describe("guest tokens", () => {
  it("expires tokens after 24 hours", async () => {
    const issuedAt = new Date("2026-07-09T12:00:00Z");
    const guest = await createGuestToken(SECRET, "Alice", issuedAt);

    expect(
      await verifyGuestToken(SECRET, guest.token, new Date("2026-07-10T11:59:59Z")),
    ).not.toBeNull();
    expect(
      await verifyGuestToken(SECRET, guest.token, new Date("2026-07-10T12:00:00Z")),
    ).toBeNull();
  });

  it("rejects tokens signed with a different secret", async () => {
    const guest = await createGuestToken(SECRET, "Alice");

    expect(
      await verifyGuestToken("a-different-secret-at-least-16-characters", guest.token),
    ).toBeNull();
  });
});
