import { describe, expect, it } from "vitest";
import { createGuestToken, renewGuestToken, verifyGuestToken } from "./guest-token";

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

  it("renews a guest under the same id and name with a full lifetime from now", async () => {
    const joinedAt = new Date("2026-07-09T12:00:00Z");
    const joined = await createGuestToken(SECRET, "Alice", joinedAt);
    const backNextDay = new Date("2026-07-10T11:00:00Z");

    const renewed = await renewGuestToken(
      SECRET,
      { sub: joined.userId, name: "Alice" },
      backNextDay,
    );

    expect(renewed.userId).toBe(joined.userId);
    const payload = await verifyGuestToken(SECRET, renewed.token, new Date("2026-07-11T10:59:59Z"));
    expect(payload).toMatchObject({ sub: joined.userId, name: "Alice" });
    expect(
      await verifyGuestToken(SECRET, joined.token, new Date("2026-07-10T12:00:00Z")),
    ).toBeNull();
    expect(
      await verifyGuestToken(SECRET, renewed.token, new Date("2026-07-11T11:00:00Z")),
    ).toBeNull();
  });

  it("renews only guest identities", async () => {
    await expect(renewGuestToken(SECRET, { sub: "user-1", name: "Alice" })).rejects.toThrow(
      "Only guest sessions can be renewed",
    );
  });
});
