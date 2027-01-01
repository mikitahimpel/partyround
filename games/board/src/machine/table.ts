import { Array as Arr, Order } from "effect";
import type { Transition } from "@partyround/game-sdk";
import { valueOf } from "../rules";
import type { BoardAction } from "../schema/action";
import type { BoardEvent } from "../schema/event";
import type { BoardQuestion, BoardTheme, FinalQuestion } from "../schema/question-set";
import type { BoardState, Cell, Score, Standing, Table } from "../schema/state";

export type BoardTransition = Transition<BoardState, BoardEvent, BoardAction>;

export const themesOf = (table: Table): ReadonlyArray<BoardTheme> =>
  table.set.rounds[table.round - 1]?.themes ?? [];

export const isLastRound = (table: Table) => table.round >= table.set.rounds.length;

// The final phases begin only when the set has a final (see `nextRound`), so this blank stands in
// for a question no screen ever shows.
const NO_FINAL: FinalQuestion = { theme: "", question: "", answer: "" };

export const finalOf = (table: Table): FinalQuestion => table.set.final ?? NO_FINAL;

export const questionAt = (table: Table, cell: Cell): BoardQuestion | undefined =>
  themesOf(table)[cell.theme]?.questions[cell.row];

export const themeTitleAt = (table: Table, cell: Cell): string =>
  themesOf(table)[cell.theme]?.title ?? "";

export const valueAt = (table: Table, cell: Cell): number => valueOf(table.round, cell.row);

export const sameCell = (left: Cell, right: Cell) =>
  left.theme === right.theme && left.row === right.row;

export const isPlayed = (table: Table, cell: Cell) =>
  table.played.some((played) => sameCell(played, cell));

/** The cells of the round still to play, theme by theme. */
export const openCells = (table: Table): ReadonlyArray<Cell> =>
  themesOf(table).flatMap((theme, themeIndex) =>
    theme.questions
      .map((_question, row) => ({ theme: themeIndex, row }))
      .filter((cell) => !isPlayed(table, cell)),
  );

const cellsOf = (table: Table) =>
  themesOf(table).reduce((total, theme) => total + theme.questions.length, 0);

export const isBoardCleared = (table: Table) => table.played.length >= cellsOf(table);

export const isContestant = (table: Table, playerId: string) => table.order.includes(playerId);

/** A game stored before the choice existed had a host. */
export const isHosted = (table: Table) => table.hosted !== false;

export const scoreOf = (table: Table, playerId: string): number =>
  table.scores.find((score) => score.playerId === playerId)?.points ?? 0;

export const addPoints = (table: Table, playerId: string, points: number): Table => ({
  ...table,
  scores: table.scores.map((score) =>
    score.playerId === playerId ? { ...score, points: score.points + points } : score,
  ),
});

export const zeroScores = (order: ReadonlyArray<string>): ReadonlyArray<Score> =>
  order.map((playerId) => ({ playerId, points: 0 }));

const byPointsAscending = Order.mapInput(Order.Number, (score: Score) => score.points);

/** Contestants from the fewest points up; equal scores keep the seating order. */
export const fewestPointsFirst = (scores: ReadonlyArray<Score>): ReadonlyArray<Score> =>
  Arr.sort(scores, byPointsAscending);

const rankOf = (scores: ReadonlyArray<Score>, score: Score) =>
  1 + scores.filter((other) => other.points > score.points).length;

export const rankStandings = (scores: ReadonlyArray<Score>): ReadonlyArray<Standing> =>
  Arr.sort(scores, Order.flip(byPointsAscending)).map((score) => ({
    ...score,
    rank: rankOf(scores, score),
  }));
