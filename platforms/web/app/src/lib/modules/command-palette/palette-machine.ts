import { Data } from "effect";

export type PaletteState = Data.TaggedEnum<{
  Closed: {};
  Browsing: { readonly query: string };
  JoiningRoom: { readonly code: string };
}>;

export const PaletteState = Data.taggedEnum<PaletteState>();

export type PaletteEvent = Data.TaggedEnum<{
  Toggled: {};
  Opened: {};
  Dismissed: {};
  QueryChanged: { readonly query: string };
  JoinRequested: {};
  CodeChanged: { readonly code: string };
  BackRequested: {};
}>;

export const PaletteEvent = Data.taggedEnum<PaletteEvent>();

export const ROOM_CODE_LENGTH = 6;
const ROOM_CODE_DISALLOWED = /[^A-Z0-9]/g;

export function normalizeRoomCode(input: string): string {
  return input.toUpperCase().replace(ROOM_CODE_DISALLOWED, "").slice(0, ROOM_CODE_LENGTH);
}

export function isCompleteRoomCode(code: string): boolean {
  return code.length === ROOM_CODE_LENGTH;
}

const closed = PaletteState.Closed();
const browsingEmpty = PaletteState.Browsing({ query: "" });

function toggle(state: PaletteState): PaletteState {
  return PaletteState.$is("Closed")(state) ? browsingEmpty : closed;
}

function open(state: PaletteState): PaletteState {
  return PaletteState.$is("Closed")(state) ? browsingEmpty : state;
}

function changeQuery(state: PaletteState, query: string): PaletteState {
  return PaletteState.$is("Browsing")(state) ? PaletteState.Browsing({ query }) : state;
}

function startJoining(state: PaletteState): PaletteState {
  return PaletteState.$is("Browsing")(state) ? PaletteState.JoiningRoom({ code: "" }) : state;
}

function changeCode(state: PaletteState, code: string): PaletteState {
  if (!PaletteState.$is("JoiningRoom")(state)) {
    return state;
  }
  return PaletteState.JoiningRoom({ code: normalizeRoomCode(code) });
}

function goBack(state: PaletteState): PaletteState {
  return PaletteState.$match(state, {
    Closed: () => state,
    Browsing: () => closed,
    JoiningRoom: () => browsingEmpty,
  });
}

export function transition(state: PaletteState, event: PaletteEvent): PaletteState {
  return PaletteEvent.$match(event, {
    Toggled: () => toggle(state),
    Opened: () => open(state),
    Dismissed: () => closed,
    QueryChanged: ({ query }) => changeQuery(state, query),
    JoinRequested: () => startJoining(state),
    CodeChanged: ({ code }) => changeCode(state, code),
    BackRequested: () => goBack(state),
  });
}
