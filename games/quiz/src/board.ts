import type { QuizTeam } from "@partyround/schema";

// The code calls it a board; players and the round setting know it as a topic grid
// («Сетка тем»), which keeps it apart from the standalone Board game («Табло»).

// A question that sets no points of its own is worth this much, on the board as everywhere.
export const DEFAULT_QUESTION_POINTS = 10;
// A question without a pack round belongs to the first one.
const FIRST_STAGE = 1;
// Answering a question the other side picked earns this share of its value, rounded down, so
// the side whose turn it is plays for the full price.
const OFF_TURN_DIVISOR = 2;

interface BoardQuestion {
  readonly id: string;
  readonly round?: number | undefined;
  readonly points?: number | undefined;
  readonly category?: string | undefined;
}

export interface BoardColumn<Question> {
  /** The column's theme; undefined holds the questions that name none. */
  readonly category: string | undefined;
  readonly questions: ReadonlyArray<Question>;
}

export const pointsOf = (question: { readonly points?: number | undefined }) =>
  question.points ?? DEFAULT_QUESTION_POINTS;

/** The pack round a question sits in; a board shows one of them at a time. */
export const stageOf = (question: BoardQuestion) => question.round ?? FIRST_STAGE;

const unplayed = <Question extends BoardQuestion>(
  questions: ReadonlyArray<Question>,
  played: ReadonlyArray<string>,
) => questions.filter((question) => !played.includes(question.id));

/** The pack round on the board: the earliest with a question left, undefined once all are. */
export const currentStage = (
  questions: ReadonlyArray<BoardQuestion>,
  played: ReadonlyArray<string>,
): number | undefined => {
  const stages = unplayed(questions, played).map(stageOf);
  return stages.length === 0 ? undefined : Math.min(...stages);
};

export const stageQuestions = <Question extends BoardQuestion>(
  questions: ReadonlyArray<Question>,
  stage: number,
): ReadonlyArray<Question> => questions.filter((question) => stageOf(question) === stage);

/** Whether the stage `question` belongs to still has a question to pick. */
export const stageHasCells = (
  questions: ReadonlyArray<BoardQuestion>,
  played: ReadonlyArray<string>,
  stage: number,
) => unplayed(stageQuestions(questions, stage), played).length > 0;

const byPoints = (left: BoardQuestion, right: BoardQuestion) => pointsOf(left) - pointsOf(right);

/** One column per theme in the order themes first appear, each cheapest question first. */
export const boardColumns = <Question extends BoardQuestion>(
  questions: ReadonlyArray<Question>,
): ReadonlyArray<BoardColumn<Question>> => {
  const categories = [...new Set(questions.map((question) => question.category))];
  return categories.map((category) => ({
    category,
    questions: questions.filter((question) => question.category === category).sort(byPoints),
  }));
};

const isStaffed = (team: QuizTeam) => team.playerIds.length > 0;

/** Who takes turns picking: the teams that have players, or else every seated player. */
export const sidesOf = (
  teams: ReadonlyArray<QuizTeam>,
  players: ReadonlyArray<string>,
): ReadonlyArray<string> => {
  const staffed = teams.filter(isStaffed).map((team) => team.id);
  return staffed.length > 0 ? staffed : players;
};

/** A player's side: their team, or the player alone when they are in none. */
export const sideOf = (teams: ReadonlyArray<QuizTeam>, playerId: string): string =>
  teams.find((team) => team.playerIds.includes(playerId))?.id ?? playerId;

/** The side after `current` in turn order; the first side when `current` has left. */
export const nextSide = (sides: ReadonlyArray<string>, current: string): string => {
  const position = sides.indexOf(current);
  return sides[(position + 1) % sides.length] ?? current;
};

/** What a correct answer earns on the board: full value on your own turn, half otherwise. */
export const boardPoints = (points: number, onTurn: boolean) =>
  onTurn ? points : Math.floor(points / OFF_TURN_DIVISOR);
