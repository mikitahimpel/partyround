import { describe, expect, it } from "vitest";
import { initialConnection, transitionConnection } from "./connection-machine";
import { CloseReason, ConnectionEvent, ConnectionState } from "./connection-state";

const run = (events: ReadonlyArray<ConnectionEvent>, from = initialConnection) =>
  events.reduce(transitionConnection, from);

const dial = ConnectionEvent.Dial();
const opened = ConnectionEvent.Opened();
const dropped = ConnectionEvent.Dropped({ message: "1006" });

describe("connection machine", () => {
  it("connects from idle", () => {
    expect(run([dial])).toEqual(ConnectionState.Connecting({ attempt: 0 }));
    expect(run([dial, opened])).toEqual(ConnectionState.Open());
  });

  it("reconnects after an open connection drops", () => {
    expect(run([dial, opened, dropped])).toEqual(ConnectionState.Reconnecting({ attempt: 1 }));
    expect(run([dial, opened, dropped, dial])).toEqual(ConnectionState.Connecting({ attempt: 1 }));
    expect(run([dial, opened, dropped, dial, opened])).toEqual(ConnectionState.Open());
  });

  it("counts failed attempts while reconnecting", () => {
    const failures = [dial, dropped, dial, dropped, dial, dropped];
    expect(run(failures)).toEqual(ConnectionState.Reconnecting({ attempt: 3 }));
  });

  it("starts counting again after a successful reconnect", () => {
    const flaky = [dial, dropped, dial, dropped, dial, opened, dropped];
    expect(run(flaky)).toEqual(ConnectionState.Reconnecting({ attempt: 1 }));
  });

  it("stays closed once closed", () => {
    const closed = run([dial, opened, ConnectionEvent.Close({ reason: CloseReason.Left() })]);
    expect(closed).toEqual(ConnectionState.Closed({ reason: CloseReason.Left() }));
    expect(run([dial, opened, dropped], closed)).toEqual(closed);
  });

  it("ignores events that do not apply", () => {
    expect(run([dropped])).toEqual(initialConnection);
    expect(run([dial, dial])).toEqual(ConnectionState.Connecting({ attempt: 0 }));
  });
});
