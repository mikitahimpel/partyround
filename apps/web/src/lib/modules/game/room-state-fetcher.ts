import type { Player, Game } from "@party-games/schema";

export interface RoomState {
  readonly game: Game | null;
  readonly players: ReadonlyArray<Player>;
}

export async function fetchRoomState(roomCode: string): Promise<RoomState> {
  const response = await fetch(`/api/ws/room/${roomCode}/state`);
  if (!response.ok) {
    return { game: null, players: [] };
  }
  const data: { game?: Game | null; players?: Player[] } = await response.json();
  return {
    game: data.game ?? null,
    players: data.players ?? [],
  };
}
