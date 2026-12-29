import { Schema } from "effect";
import { onlineSeats, type Seat } from "@partyround/game-sdk";

/** A place at the table: someone who joined, or a seat still open to the code. */
export const LobbySeat = Schema.TaggedUnion({
  Player: {
    playerId: Schema.String,
    name: Schema.String,
    isYou: Schema.Boolean,
    isHost: Schema.Boolean,
    isReady: Schema.Boolean,
  },
  Open: { index: Schema.Number },
});
export type LobbySeat = typeof LobbySeat.Type;
export type LobbyPlayer = typeof LobbySeat.cases.Player.Type;

/**
 * What the lobby is waiting for, most pressing first. The screens turn each case into a line;
 * `WaitingForTwo` names both players, `WaitingForMany` only counts them.
 */
export const LobbyStatus = Schema.TaggedUnion({
  NeedPlayers: { missing: Schema.Number },
  YouNotReady: {},
  WaitingForOne: { name: Schema.String },
  WaitingForTwo: { first: Schema.String, second: Schema.String },
  WaitingForMany: { count: Schema.Number },
  AllReady: {},
  Starting: {},
});
export type LobbyStatus = typeof LobbyStatus.Type;

export interface LobbyInput {
  readonly seats: ReadonlyArray<Seat>;
  readonly viewerId: string;
  readonly maxPlayers: number | null;
  // The game's own minimum; the room refuses to start with fewer.
  readonly minPlayers: number;
  readonly starting: boolean;
}

export interface LobbyView {
  // The players who are here, in the order they sat down, then every open seat.
  readonly seats: ReadonlyArray<LobbySeat>;
  readonly joined: number;
  readonly ready: number;
  readonly capacity: number;
  readonly open: number;
  readonly isHost: boolean;
  readonly isReady: boolean;
  readonly status: LobbyStatus;
  // Only the host starts, and only once everyone here is ready.
  readonly canStart: boolean;
}

const { Player, Open } = LobbySeat.cases;
const statusCase = LobbyStatus.cases;

const playerOf = (seat: Seat, viewerId: string): LobbyPlayer =>
  Player.make({
    playerId: seat.playerId,
    name: seat.name,
    isYou: seat.playerId === viewerId,
    isHost: seat.role === "host",
    isReady: seat.readiness === "ready",
  });

const waitingFor = (others: ReadonlyArray<LobbyPlayer>): LobbyStatus => {
  const [first, second] = others;
  if (first === undefined) return statusCase.AllReady.make({});
  if (second === undefined) return statusCase.WaitingForOne.make({ name: first.name });
  if (others.length === 2) {
    return statusCase.WaitingForTwo.make({ first: first.name, second: second.name });
  }
  return statusCase.WaitingForMany.make({ count: others.length });
};

const statusOf = (
  players: ReadonlyArray<LobbyPlayer>,
  input: LobbyInput,
  viewer: LobbyPlayer | undefined,
): LobbyStatus => {
  if (input.starting) return statusCase.Starting.make({});
  const missing = input.minPlayers - players.length;
  if (missing > 0) return statusCase.NeedPlayers.make({ missing });
  if (viewer !== undefined && !viewer.isReady) return statusCase.YouNotReady.make({});
  return waitingFor(players.filter((player) => !player.isReady));
};

export const lobbyView = (input: LobbyInput): LobbyView => {
  const players = onlineSeats(input.seats).map((seat) => playerOf(seat, input.viewerId));
  const viewer = players.find((player) => player.isYou);
  // A room without a cap still shows the players who came.
  const capacity = Math.max(input.maxPlayers ?? players.length, players.length);
  const open = capacity - players.length;
  const openSeats = Array.from({ length: open }, (_, index) => Open.make({ index }));
  const status = statusOf(players, input, viewer);
  const isHost = viewer?.isHost === true;
  return {
    seats: [...players, ...openSeats],
    joined: players.length,
    ready: players.filter((player) => player.isReady).length,
    capacity,
    open,
    isHost,
    isReady: viewer?.isReady === true,
    status,
    canStart: isHost && status._tag === "AllReady",
  };
};
