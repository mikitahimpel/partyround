import { findSeat, type ClientContext } from "@partyround/game-sdk";
import type { PublicQuizAnswer, PublicQuizQuestion, QuizTeam } from "@partyround/schema";
import { sideOf } from "./board";
import type { RevealView } from "./view";

/** How one side did on the question just closed: a team, or a player who plays alone. */
export interface SideOutcome {
  readonly sideId: string;
  readonly name: string;
  readonly isTeam: boolean;
  readonly answered: boolean;
  readonly isCorrect: boolean;
  readonly points: number;
  /** What the side answered, as the table reads it: option labels, or the typed text. */
  readonly given: string | undefined;
  readonly isViewer: boolean;
}

/** The answer to the question just closed, as every screen shows it. */
export interface RevealModel {
  readonly question: PublicQuizQuestion;
  /** The options to mark correct; empty for a typed question. */
  readonly correctOptionIds: ReadonlyArray<string>;
  /** What counts as right, readable: the correct options' labels or the accepted spellings. */
  readonly correctLabels: ReadonlyArray<string>;
  readonly explanation: string | undefined;
  /** Correct sides first, then wrong ones, then sides that gave no answer. */
  readonly outcomes: ReadonlyArray<SideOutcome>;
  readonly viewerOutcome: SideOutcome | undefined;
}

const isTyped = (question: PublicQuizQuestion) => question.controlType === "text-input";

const labelsOf = (question: PublicQuizQuestion, optionIds: ReadonlyArray<string>) =>
  question.options.filter((option) => optionIds.includes(option.id)).map((option) => option.label);

const givenOf = (question: PublicQuizQuestion, answer: PublicQuizAnswer | undefined) => {
  if (answer === undefined) return undefined;
  if (isTyped(question)) return answer.textAnswer;
  return labelsOf(question, answer.selectedOptionIds ?? []).join(", ");
};

// The sides that answer: every team with players, then every seated player in no team.
const sidesAt = (teams: ReadonlyArray<QuizTeam>, context: ClientContext) => {
  const staffed = teams.filter((team) => team.playerIds.length > 0);
  const inTeams = new Set(staffed.flatMap((team) => team.playerIds));
  const loners = context.seats.filter((seat) => !inTeams.has(seat.playerId));
  return [
    ...staffed.map((team) => ({ sideId: team.id, name: team.name, isTeam: true })),
    ...loners.map((seat) => ({ sideId: seat.playerId, name: seat.name, isTeam: false })),
  ];
};

const OUTCOME_ORDER = (outcome: SideOutcome) => {
  if (outcome.isCorrect) return 0;
  return outcome.answered ? 1 : 2;
};

const byOutcome = (left: SideOutcome, right: SideOutcome) =>
  OUTCOME_ORDER(left) - OUTCOME_ORDER(right) || right.points - left.points;

export const revealModelOf = (
  reveal: RevealView,
  question: PublicQuizQuestion,
  teams: ReadonlyArray<QuizTeam>,
  answers: ReadonlyArray<PublicQuizAnswer>,
  context: ClientContext,
): RevealModel => {
  const closed = answers.filter((answer) => answer.questionId === question.id);
  const viewerSide = sideOf(teams, context.viewer);
  const outcomes = sidesAt(teams, context).map((side): SideOutcome => {
    const answer = closed.find((candidate) => sideOf(teams, candidate.userId) === side.sideId);
    return {
      ...side,
      answered: answer !== undefined,
      isCorrect: answer?.isCorrect === true,
      points: answer?.points ?? 0,
      given: givenOf(question, answer),
      isViewer: side.sideId === viewerSide,
    };
  });
  const typed = isTyped(question);
  return {
    question,
    correctOptionIds: typed ? [] : reveal.accepted,
    correctLabels: typed ? reveal.accepted : labelsOf(question, reveal.accepted),
    explanation: reveal.explanation,
    outcomes: [...outcomes].sort(byOutcome),
    viewerOutcome: findSeat(context.seats, context.viewer)
      ? outcomes.find((outcome) => outcome.isViewer)
      : undefined,
  };
};
