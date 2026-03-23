import type { Player, Game, Role } from "@party-games/schema";

export interface RoomState {
  readonly game: Game | null;
  readonly players: ReadonlyArray<Player>;
  readonly roles: ReadonlyArray<Role>;
  readonly questions: ReadonlyArray<unknown>;
}

export async function fetchRoomState(roomCode: string): Promise<RoomState> {
  const response = await fetch(`/api/ws/room/${roomCode}/state`);
  if (!response.ok) {
    return { game: null, players: [], roles: [], questions: [] };
  }
  const data: {
    game?: Game | null;
    players?: Player[];
    roles?: Role[];
    questions?: unknown[];
  } = await response.json();
  return {
    game: data.game ?? null,
    players: data.players ?? [],
    roles: data.roles ?? [],
    questions: data.questions ?? [],
  };
}
