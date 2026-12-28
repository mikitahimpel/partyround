import { ConnectionEvent, ConnectionState, type CloseReason } from "./connection-state";

const FIRST_ATTEMPT = 0;

const dial = (state: ConnectionState): ConnectionState =>
  ConnectionState.$match(state, {
    Idle: () => ConnectionState.Connecting({ attempt: FIRST_ATTEMPT }),
    Connecting: () => state,
    Open: () => state,
    Reconnecting: ({ attempt }) => ConnectionState.Connecting({ attempt }),
    Closed: () => state,
  });

const opened = (state: ConnectionState): ConnectionState =>
  ConnectionState.$is("Closed")(state) ? state : ConnectionState.Open();

const dropped = (state: ConnectionState): ConnectionState =>
  ConnectionState.$match(state, {
    Idle: () => state,
    Connecting: ({ attempt }) => ConnectionState.Reconnecting({ attempt: attempt + 1 }),
    Open: () => ConnectionState.Reconnecting({ attempt: FIRST_ATTEMPT + 1 }),
    Reconnecting: () => state,
    Closed: () => state,
  });

const close = (state: ConnectionState, reason: CloseReason): ConnectionState =>
  ConnectionState.$is("Closed")(state) ? state : ConnectionState.Closed({ reason });

export const transitionConnection = (
  state: ConnectionState,
  event: ConnectionEvent,
): ConnectionState =>
  ConnectionEvent.$match(event, {
    Dial: () => dial(state),
    Opened: () => opened(state),
    Dropped: () => dropped(state),
    Close: ({ reason }) => close(state, reason),
  });

export const initialConnection: ConnectionState = ConnectionState.Idle();
