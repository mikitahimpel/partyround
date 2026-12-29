import type { Seat } from "@partyround/game-sdk";
import type { Player } from "@partyround/schema";

export const PREVIEW_VIEWER = "alice";
export const PREVIEW_ROOM_CODE = "FRI42K";

const NAMES = ["alice", "bob", "cara", "dan", "eli", "fox"] as const;
const READY_IN_LOBBY = 3;

// One stage name long enough to overflow a phone row, so every preview shows how names truncate.
const DISPLAY_NAMES: Partial<Record<(typeof NAMES)[number], string>> = {
  fox: "Alexandra Konstantinopolskaya",
};

const toPlayer = (name: (typeof NAMES)[number], index: number, readyCount: number): Player => ({
  userId: name,
  displayName: DISPLAY_NAMES[name] ?? name,
  isAdmin: index === 0,
  status: index < readyCount ? "ready" : "not-ready",
});

export const lobbyPlayers: ReadonlyArray<Player> = NAMES.map((name, index) =>
  toPlayer(name, index, READY_IN_LOBBY),
);

export const seatedPlayers: ReadonlyArray<Player> = NAMES.map((name, index) =>
  toPlayer(name, index, NAMES.length),
);

const seatOf = (player: Player): Seat => ({
  playerId: player.userId,
  name: player.displayName,
  role: player.isAdmin ? "host" : "guest",
  presence: "online",
  readiness: player.status === "ready" ? "ready" : "waiting",
});

/** The lobby's table: the first three are ready, the rest are not yet. */
export const lobbySeats: ReadonlyArray<Seat> = lobbyPlayers.map(seatOf);

export const previewSeats: ReadonlyArray<Seat> = seatedPlayers.map((player) => ({
  playerId: player.userId,
  name: player.displayName,
  role: player.isAdmin ? "host" : "guest",
  presence: "online",
  readiness: "ready",
}));
