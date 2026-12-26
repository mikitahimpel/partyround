import type { Seat } from "@partyround/game-core";
import type { Player } from "@partyround/schema";

export const PREVIEW_VIEWER = "alice";
export const PREVIEW_ROOM_CODE = "FRI42K";

const NAMES = ["alice", "bob", "cara", "dan", "eli", "fox"] as const;
const READY_IN_LOBBY = 3;

const toPlayer = (name: string, index: number, readyCount: number): Player => ({
  userId: name,
  displayName: name,
  isAdmin: index === 0,
  status: index < readyCount ? "ready" : "not-ready",
});

export const lobbyPlayers: ReadonlyArray<Player> = NAMES.map((name, index) =>
  toPlayer(name, index, READY_IN_LOBBY),
);

export const seatedPlayers: ReadonlyArray<Player> = NAMES.map((name, index) =>
  toPlayer(name, index, NAMES.length),
);

export const previewSeats: ReadonlyArray<Seat> = seatedPlayers.map((player) => ({
  playerId: player.userId,
  name: player.displayName,
  role: player.isAdmin ? "host" : "guest",
  presence: "online",
  readiness: "ready",
}));
