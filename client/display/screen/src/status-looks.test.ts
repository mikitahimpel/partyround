import { describe, expect, it } from "@effect/vitest";
import { CloseReason, ConnectionState } from "@partyround/client-session";

import { appleTvSurface, browserSurface, statusLooksFor, waitingLookOf } from "./status-looks.ts";

describe("status looks", () => {
  it("names the device the room is shown on", () => {
    expect(statusLooksFor(appleTvSurface, "en").starting.title).toBe("Setting up this TV");
    expect(statusLooksFor(browserSurface, "en").revoked.title).toBe("This screen was disconnected");
  });

  it("speaks Russian when the screen does", () => {
    expect(statusLooksFor(appleTvSurface, "ru").starting.title).toBe("Настраиваем этот телевизор");
    expect(statusLooksFor(browserSurface, "ru").revoked.title).toBe("Этот экран отключён");
  });

  it("waits for the room until its socket gives up", () => {
    const looks = statusLooksFor(browserSurface, "en");
    const closed = ConnectionState.Closed({ reason: CloseReason.GaveUp({ attempts: 5 }) });
    expect(waitingLookOf(looks, ConnectionState.Connecting({ attempt: 1 }))).toBe(looks.joining);
    expect(waitingLookOf(looks, closed)).toBe(looks.offline);
  });
});
