import { describe, expect, it } from "@effect/vitest";
import { CloseReason, ConnectionState } from "@partyround/client-session";

import { appleTvSurface, browserSurface, statusLooksFor, waitingLookOf } from "./status-looks.ts";

describe("status looks", () => {
  it("names the device the room is shown on", () => {
    expect(statusLooksFor(appleTvSurface).starting.title).toBe("Setting up this TV");
    expect(statusLooksFor(browserSurface).revoked.title).toBe("This screen was disconnected");
  });

  it("waits for the room until its socket gives up", () => {
    const looks = statusLooksFor(browserSurface);
    const closed = ConnectionState.Closed({ reason: CloseReason.GaveUp({ attempts: 5 }) });
    expect(waitingLookOf(looks, ConnectionState.Connecting({ attempt: 1 }))).toBe(looks.joining);
    expect(waitingLookOf(looks, closed)).toBe(looks.offline);
  });
});
