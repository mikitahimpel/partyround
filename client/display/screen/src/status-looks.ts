import type { ConnectionState } from "@partyround/client-session";
import type { PropName } from "@partyround/display-model";

export type StatusTone = "game" | "warning" | "danger";

/** A moment between rooms, composed around a prop: what is happening and what comes next. */
export interface StatusLook {
  readonly prop: PropName;
  readonly eyebrow: string;
  readonly title: string;
  readonly detail: string;
  readonly tone?: StatusTone;
  readonly busy?: boolean;
  readonly faded?: boolean;
}

/** What the screen calls itself in copy, and how it gets back online. */
export interface DisplaySurface {
  /** "TV" on the Apple TV, "screen" in a browser. */
  readonly noun: string;
  /** The last line of the offline screen. */
  readonly offlineAdvice: string;
}

export const appleTvSurface: DisplaySurface = {
  noun: "TV",
  offlineAdvice: "Check the TV's network, then reopen PartyRound.",
};

export const browserSurface: DisplaySurface = {
  noun: "screen",
  offlineAdvice: "Check this computer's network, then reload the page.",
};

export interface StatusLooks {
  readonly starting: StatusLook;
  readonly codeExpired: StatusLook;
  readonly revoked: StatusLook;
  readonly loadingRoom: StatusLook;
  readonly roomMissing: StatusLook;
  readonly joining: StatusLook;
  readonly offline: StatusLook;
  readonly switchingGame: StatusLook;
}

export const statusLooksFor = ({ noun, offlineAdvice }: DisplaySurface): StatusLooks => ({
  starting: {
    prop: "lobby-invite-stage",
    eyebrow: "PartyRound",
    title: `Setting up this ${noun}`,
    detail: "Getting a pairing code…",
    busy: true,
  },
  codeExpired: {
    prop: "invite-code-tile",
    eyebrow: "Pairing",
    title: "That code expired",
    detail: "Getting a fresh one…",
    tone: "warning",
    busy: true,
    faded: true,
  },
  revoked: {
    prop: "host-pass-stage-cutout",
    eyebrow: "Disconnected",
    title: `This ${noun} was disconnected`,
    detail: "The host removed it from the room. A new pairing code is on its way.",
    tone: "danger",
    faded: true,
  },
  loadingRoom: {
    prop: "game-room-hero",
    eyebrow: "Paired",
    title: "Opening the room",
    detail: "Bringing up the lobby…",
    busy: true,
  },
  roomMissing: {
    prop: "game-room-hero",
    eyebrow: "Room closed",
    title: "That room is gone",
    detail: `Ask the host to pair this ${noun} with a room that is still open.`,
    tone: "warning",
    faded: true,
  },
  joining: {
    prop: "game-room-hero",
    eyebrow: "Connecting",
    title: "Joining the room",
    detail: "The room appears as soon as it answers…",
    busy: true,
  },
  offline: {
    prop: "lobby-invite-stage",
    eyebrow: "Offline",
    title: "Lost the room",
    detail: offlineAdvice,
    tone: "danger",
    faded: true,
  },
  switchingGame: {
    prop: "landing-how-run-round",
    eyebrow: "Game night",
    title: "Next game coming up",
    detail: "The host moved the table on. It appears here in a moment…",
    busy: true,
  },
});

/** A room without a view yet is still joining, unless its socket gave up. */
export const waitingLookOf = (looks: StatusLooks, connection: ConnectionState): StatusLook =>
  connection._tag === "Closed" ? looks.offline : looks.joining;
