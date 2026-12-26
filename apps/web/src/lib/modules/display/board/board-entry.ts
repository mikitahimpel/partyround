import { findSeat, type Seat } from "@partyround/game-core";

export type BoardMark = "turn" | "guessed" | "none";

export interface BoardEntry {
  readonly id: string;
  readonly name: string;
  readonly score: number | null;
  readonly mark: BoardMark;
}

export interface Board {
  readonly kind: "scores" | "guesses";
  readonly entries: ReadonlyArray<BoardEntry>;
}

export const emptyBoard: Board = { kind: "scores", entries: [] };

export const nameOf = (seats: ReadonlyArray<Seat>, playerId: string) =>
  findSeat(seats, playerId)?.name ?? playerId;

const byScoreThenName = (left: BoardEntry, right: BoardEntry) =>
  (right.score ?? 0) - (left.score ?? 0) || left.name.localeCompare(right.name);

export const rankedBoard = (entries: ReadonlyArray<BoardEntry>): Board => ({
  kind: "scores",
  entries: [...entries].sort(byScoreThenName),
});
