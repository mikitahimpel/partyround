import { describe, expect, it } from "vitest";
import { statusOfPhase, statusToSave, statusWhenEmptied } from "./room-status";

describe("a room's saved status", () => {
  it("follows the phase: the lobby, a game on from the countdown, a game over", () => {
    expect(statusOfPhase("Lobby")).toBe("open");
    expect(statusOfPhase("Starting")).toBe("active");
    expect(statusOfPhase("Playing")).toBe("active");
    expect(statusOfPhase("Finished")).toBe("completed");
  });

  it("is written only when it changes", () => {
    expect(statusToSave("created", "Lobby")).toBe("open");
    expect(statusToSave("open", "Playing")).toBe("active");
    expect(statusToSave("active", "Playing")).toBeUndefined();
    expect(statusToSave("active", "Finished")).toBe("completed");
    expect(statusToSave("completed", "Lobby")).toBe("open");
  });

  it("never takes a put-away room out of the archive", () => {
    expect(statusToSave("archived", "Playing")).toBeUndefined();
    expect(statusWhenEmptied("archived", true)).toBeUndefined();
  });

  it("closes a live room once everyone has gone", () => {
    expect(statusWhenEmptied("active", true)).toBe("completed");
    expect(statusWhenEmptied("open", true)).toBe("completed");
    expect(statusWhenEmptied("open", false)).toBe("created");
    expect(statusWhenEmptied("completed", true)).toBeUndefined();
  });
});
