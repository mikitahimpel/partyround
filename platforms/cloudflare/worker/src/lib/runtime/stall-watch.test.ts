import { afterEach, describe, expect, it, vi } from "@effect/vitest";
import { watchStall } from "./stall-watch";

const PAST_REPORT_MS = 6_000;

describe("watchStall", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("logs the route and state of a request still pending", async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    let finish = () => {};
    const pending = new Promise<void>((resolve) => (finish = resolve));

    const watched = watchStall(
      "GET api /users/me",
      () => pending,
      () => ({ apiReady: false }),
    );
    await vi.advanceTimersByTimeAsync(PAST_REPORT_MS);
    finish();
    await watched;

    expect(warn).toHaveBeenCalledTimes(1);
    expect(JSON.parse(warn.mock.calls[0]![0] as string)).toMatchObject({
      message: "Request still pending",
      route: "GET api /users/me",
      apiReady: false,
      inFlight: 1,
    });
  });

  it("stays quiet for a request that answers in time", async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    await watchStall(
      "GET api /health",
      async () => "ok",
      () => ({}),
    );
    await vi.advanceTimersByTimeAsync(PAST_REPORT_MS);

    expect(warn).not.toHaveBeenCalled();
  });
});
