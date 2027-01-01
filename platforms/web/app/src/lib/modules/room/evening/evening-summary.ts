import { rankByScore, splitPodium, type Place } from "@partyround/game-sdk";
import type { GameModeId } from "@partyround/schema";

/** One player's points in one game, as the room's session keeps them. */
export interface SessionScore {
  readonly playerId: string;
  readonly name: string;
  readonly points: number;
}

/** A game the room played: only the fields the evening reads from a room session. */
export interface PlayedSession {
  readonly id: string;
  readonly gameId: GameModeId;
  readonly startedAt: number;
  readonly endedAt?: number;
  /** Absent for a game that ended without scores (left early, or ranks no players). */
  readonly scores?: ReadonlyArray<SessionScore>;
}

export interface ScoredGame {
  readonly id: string;
  readonly gameId: GameModeId;
}

/** A player's line in the evening's table: their points in each game, then the total. */
export interface EveningRow {
  readonly playerId: string;
  readonly name: string;
  /** One cell per scored game, in the order they were played; `null` where they sat out. */
  readonly points: ReadonlyArray<number | null>;
  readonly total: number;
}

/** A standing the podium draws: the evening's total as the score. */
export interface EveningStanding {
  readonly id: string;
  readonly name: string;
  readonly score: number;
}

export interface EveningSummary {
  readonly games: ReadonlyArray<ScoredGame>;
  /** Highest total first; among equals, the one who came first. */
  readonly rows: ReadonlyArray<EveningRow>;
  readonly podium: ReadonlyArray<Place<EveningStanding>>;
  readonly startedAt: number | null;
  readonly endedAt: number | null;
}

type Scored = PlayedSession & { readonly scores: ReadonlyArray<SessionScore> };

const isScored = (session: PlayedSession): session is Scored =>
  session.scores !== undefined && session.scores.length > 0;

// Everyone who scored in any game, under the name they had in the latest one.
const playersOf = (games: ReadonlyArray<Scored>) => {
  const names = new Map<string, string>();
  for (const game of games) for (const score of game.scores) names.set(score.playerId, score.name);
  return names;
};

const pointsIn = (game: Scored, playerId: string) =>
  game.scores.find((score) => score.playerId === playerId)?.points ?? null;

const rowOf = (games: ReadonlyArray<Scored>, playerId: string, name: string): EveningRow => {
  const points = games.map((game) => pointsIn(game, playerId));
  const total = points.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  return { playerId, name, points, total };
};

const lastEnd = (sessions: ReadonlyArray<PlayedSession>) => {
  const ends = sessions.flatMap((session) =>
    session.endedAt === undefined ? [] : [session.endedAt],
  );
  return ends.length === 0 ? null : Math.max(...ends);
};

/** The evening from the room's sessions, first to last: a column per scored game, a podium. */
export const eveningSummaryOf = (sessions: ReadonlyArray<PlayedSession>): EveningSummary => {
  const scored = sessions.filter(isScored);
  const players = [...playersOf(scored)];
  const rows = players
    .map(([playerId, name]) => rowOf(scored, playerId, name))
    .sort((left, right) => right.total - left.total);
  const standings = rows.map((row) => ({ id: row.playerId, name: row.name, score: row.total }));
  const { podium } = splitPodium(rankByScore(standings));
  return {
    games: scored.map((session) => ({ id: session.id, gameId: session.gameId })),
    rows,
    podium,
    startedAt: sessions[0]?.startedAt ?? null,
    endedAt: lastEnd(sessions),
  };
};
