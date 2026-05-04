import type { ApiClient } from "$lib/core";
import type { Player, Game, Role, QuizQuestion, QuizAnswer, QuizTeam } from "@party-games/schema";

export type RoomState = {
  readonly game: Game | null;
  readonly players: ReadonlyArray<Player>;
  readonly roles: ReadonlyArray<Role>;
  readonly questions: ReadonlyArray<QuizQuestion>;
  readonly answers: ReadonlyArray<QuizAnswer>;
  readonly teams: ReadonlyArray<QuizTeam>;
};

export async function fetchRoomState(
  apiClient: ApiClient,
  roomCode: string,
  token?: string | null,
): Promise<RoomState> {
  try {
    const response = await apiClient.fetch(`/ws/room/${roomCode}/state`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!response.ok) throw new Error(`Failed to fetch room state: ${response.status}`);

    const data = (await response.json()) as {
      game?: Game | null;
      players?: Player[];
      roles?: Role[];
      questions?: QuizQuestion[];
      answers?: QuizAnswer[];
      teams?: QuizTeam[];
    };
    return {
      game: data.game ?? null,
      players: data.players ?? [],
      roles: data.roles ?? [],
      questions: data.questions ?? [],
      answers: data.answers ?? [],
      teams: data.teams ?? [],
    };
  } catch {
    return { game: null, players: [], roles: [], questions: [], answers: [], teams: [] };
  }
}
