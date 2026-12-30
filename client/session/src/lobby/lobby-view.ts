import { Schema } from "effect";
import { onlineSeats, type Lineup, type Seat } from "@partyround/game-sdk";

/** A place at the table: someone who joined, or a seat still open to the code. */
export const LobbySeat = Schema.TaggedUnion({
  Player: {
    playerId: Schema.String,
    name: Schema.String,
    isYou: Schema.Boolean,
    isHost: Schema.Boolean,
    isReady: Schema.Boolean,
    // A host who only presents: seated, but never ready or waiting like a player.
    presents: Schema.Boolean,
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
  // The room's seats, the host's included.
  readonly maxPlayers: number | null;
  // The game's own minimum and the host's part; the room refuses to start with fewer.
  readonly lineup: Lineup;
  readonly starting: boolean;
}

export interface LobbyView {
  // Everyone here, in the order they sat down, then every open seat.
  readonly seats: ReadonlyArray<LobbySeat>;
  // The counts are of players: a host who only presents is seated but never counted.
  readonly joined: number;
  readonly ready: number;
  readonly capacity: number;
  readonly open: number;
  readonly isHost: boolean;
  readonly isReady: boolean;
  // Whether the viewer gets ready at all: a host who only presents does not.
  readonly needsReady: boolean;
  readonly status: LobbyStatus;
  // Only the host starts, and only once everyone here is ready.
  readonly canStart: boolean;
}

const { Player, Open } = LobbySeat.cases;
const statusCase = LobbyStatus.cases;

const playerOf = (seat: Seat, viewerId: string, lineup: Lineup): LobbyPlayer =>
  Player.make({
    playerId: seat.playerId,
    name: seat.name,
    isYou: seat.playerId === viewerId,
    isHost: seat.role === "host",
    isReady: seat.readiness === "ready",
    presents: seat.role === "host" && lineup.host === "presents",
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
  const missing = input.lineup.minPlayers - players.length;
  if (missing > 0) return statusCase.NeedPlayers.make({ missing });
  if (viewer !== undefined && !viewer.isReady) return statusCase.YouNotReady.make({});
  return waitingFor(players.filter((player) => !player.isReady));
};

// A host who only presents takes one of the room's seats but none of the players'.
const playerCap = (input: LobbyInput) => {
  if (input.maxPlayers === null) return null;
  return input.lineup.host === "presents" ? input.maxPlayers - 1 : input.maxPlayers;
};

const isPlaying = (lineup: Lineup) => (seat: LobbyPlayer) =>
  lineup.host === "plays" || !seat.isHost;

export const lobbyView = (input: LobbyInput): LobbyView => {
  const seated = onlineSeats(input.seats).map((seat) =>
    playerOf(seat, input.viewerId, input.lineup),
  );
  const players = seated.filter(isPlaying(input.lineup));
  const viewer = players.find((player) => player.isYou);
  // A room without a cap still shows the players who came.
  const capacity = Math.max(playerCap(input) ?? players.length, players.length);
  const open = capacity - players.length;
  const openSeats = Array.from({ length: open }, (_, index) => Open.make({ index }));
  const status = statusOf(players, input, viewer);
  const isHost = seated.some((seat) => seat.isYou && seat.isHost);
  return {
    seats: [...seated, ...openSeats],
    joined: players.length,
    ready: players.filter((player) => player.isReady).length,
    capacity,
    open,
    isHost,
    isReady: viewer?.isReady === true,
    needsReady: viewer !== undefined,
    status,
    canStart: isHost && status._tag === "AllReady",
  };
};
