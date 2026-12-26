import type { StatusLook } from "./status-screens.tsx";

export const startingLook: StatusLook = {
  prop: "lobby-invite-stage",
  eyebrow: "PartyRound",
  title: "Setting up this TV",
  detail: "Getting a pairing code…",
  busy: true,
};

export const codeExpiredLook: StatusLook = {
  prop: "invite-code-tile",
  eyebrow: "Pairing",
  title: "That code expired",
  detail: "Getting a fresh one…",
  tone: "warning",
  busy: true,
  faded: true,
};

export const revokedLook: StatusLook = {
  prop: "host-pass-stage-cutout",
  eyebrow: "Disconnected",
  title: "This TV was disconnected",
  detail: "The host removed it from the room. A new pairing code is on its way.",
  tone: "danger",
  faded: true,
};

export const loadingRoomLook: StatusLook = {
  prop: "game-room-hero",
  eyebrow: "Paired",
  title: "Opening the room",
  detail: "Bringing up the lobby…",
  busy: true,
};

export const roomMissingLook: StatusLook = {
  prop: "game-room-hero",
  eyebrow: "Room closed",
  title: "That room is gone",
  detail: "Ask the host to pair this TV with a room that is still open.",
  tone: "warning",
  faded: true,
};

export const joiningLook: StatusLook = {
  prop: "game-room-hero",
  eyebrow: "Connecting",
  title: "Joining the room",
  detail: "The room appears as soon as it answers…",
  busy: true,
};

export const offlineLook: StatusLook = {
  prop: "lobby-invite-stage",
  eyebrow: "Offline",
  title: "Lost the room",
  detail: "Check the TV's network, then reopen PartyRound.",
  tone: "danger",
  faded: true,
};
