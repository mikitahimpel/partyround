import type { ApiClient } from "$lib/core";
import type { Player, Game, Role, QuizQuestion } from "@party-games/schema";

export type RoomState = {
  readonly game: Game | null;
  readonly players: ReadonlyArray<Player>;
  readonly roles: ReadonlyArray<Role>;
  readonly questions: ReadonlyArray<QuizQuestion>;
};

export async function fetchRoomState(apiClient: ApiClient, roomCode: string): Promise<RoomState> {
  try {
    const data = await apiClient.get<{
      game?: Game | null;
      players?: Player[];
      roles?: Role[];
      questions?: QuizQuestion[];
    }>(`/ws/room/${roomCode}/state`);
    return {
      game: data.game ?? null,
      players: data.players ?? [],
      roles: data.roles ?? [],
      questions: data.questions ?? [],
    };
  } catch {
    return { game: null, players: [], roles: [], questions: [] };
  }
}
