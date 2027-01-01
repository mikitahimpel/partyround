import { Data } from "effect";
import { valueOf } from "../rules";
import { summarizeSet, type QuestionSet } from "../schema/question-set";
import {
  BoardState,
  type Bidding,
  type Cell,
  type PlayedCell,
  type FinalAnswers,
  type FinalJudging,
  type FinalWagers,
  type Table,
} from "../schema/state";
import { finalOf, isPlayed, questionAt, themesOf, themeTitleAt, valueAt } from "../machine/table";
import { nextToJudge } from "../machine/final";
import {
  BoardView,
  type CellIntro,
  type Prompt,
  type PublicBoard,
  type ReviewCell,
  type Submission,
} from "./view-schema";

type Audience = Data.TaggedEnum<{
  Player: { readonly playerId: string };
  Display: {};
}>;
const Audience = Data.taggedEnum<Audience>();

const isHostOf = (table: Table, audience: Audience) =>
  audience._tag === "Player" && audience.playerId === table.hostId;

const viewerId = (audience: Audience) => (audience._tag === "Player" ? audience.playerId : null);

const publicBoard = (table: Table): PublicBoard => ({
  round: table.round,
  themes: themesOf(table).map((theme, themeIndex) => ({
    title: theme.title,
    cells: theme.questions.map((_question, row) => ({
      value: valueOf(table.round, row),
      played: isPlayed(table, { theme: themeIndex, row }),
    })),
  })),
});

// A log entry names the round it was played in, so its question is looked up in that round.
const reviewCellOf = (set: QuestionSet, played: PlayedCell): ReviewCell => {
  const theme = set.rounds[played.round - 1]?.themes[played.cell.theme];
  const question = theme?.questions[played.cell.row];
  const image = question?.image === undefined ? {} : { image: question.image };
  return {
    round: played.round,
    theme: theme?.title ?? "",
    value: valueOf(played.round, played.cell.row),
    question: question?.question ?? "",
    ...image,
    answer: question?.answer ?? "",
    attempts: played.attempts,
  };
};

// Only cells already shown are logged, so the review never holds an answer still in play.
const reviewOf = (set: QuestionSet, log: ReadonlyArray<PlayedCell> | undefined) =>
  log === undefined ? {} : { review: log.map((played) => reviewCellOf(set, played)) };

const onBoard = (table: Table) => ({
  language: table.set.locale,
  board: publicBoard(table),
  scores: table.scores,
  hostId: table.hostId,
  chooserId: table.chooserId,
  ...reviewOf(table.set, table.log),
});

const introOf = (table: Table, cell: Cell): CellIntro => ({
  cell,
  theme: themeTitleAt(table, cell),
  value: valueAt(table, cell),
  special: questionAt(table, cell)?.special ?? null,
});

const promptOf = (table: Table, cell: Cell): Prompt => {
  const question = questionAt(table, cell);
  const image = question?.image === undefined ? {} : { image: question.image };
  return { ...introOf(table, cell), question: question?.question ?? "", ...image };
};

const answerOf = (table: Table, cell: Cell) => questionAt(table, cell)?.answer ?? "";

/** The answer travels only to the host, who judges, until the question is revealed. */
const hostAnswer = (table: Table, cell: Cell, audience: Audience) =>
  isHostOf(table, audience) ? { answer: answerOf(table, cell) } : {};

const ownBid = (state: Bidding, audience: Audience) => {
  const bid = state.bids.find((entry) => entry.playerId === viewerId(audience));
  return bid === undefined ? {} : { ownBid: { amount: bid.amount } };
};

const finalPrompt = (table: Table) => {
  const final = finalOf(table);
  const image = final.image === undefined ? {} : { image: final.image };
  return { theme: final.theme, question: final.question, ...image };
};

const finalHostAnswer = (table: Table, audience: Audience) =>
  isHostOf(table, audience) ? { answer: finalOf(table).answer } : {};

const submissionOf = (
  state: FinalWagers | FinalAnswers | FinalJudging,
  playerId: string,
): Submission => {
  const wager = state.wagers.find((entry) => entry.playerId === playerId)?.wager ?? 0;
  const responses = state._tag === "FinalWagers" ? [] : state.responses;
  const response = responses.find((entry) => entry.playerId === playerId)?.response;
  return { playerId, wager, ...(response === undefined ? {} : { response }) };
};

const ownSubmission = (state: FinalWagers | FinalAnswers | FinalJudging, audience: Audience) => {
  const playerId = viewerId(audience);
  if (playerId === null || !state.finalists.includes(playerId)) return {};
  const sent = state.wagers.some((entry) => entry.playerId === playerId);
  return sent ? { own: submissionOf(state, playerId) } : {};
};

const upcomingFor = (state: FinalJudging, audience: Audience) => {
  const next = nextToJudge(state);
  if (next === undefined || !isHostOf(state.table, audience)) return {};
  return { upcoming: submissionOf(state, next) };
};

const project = (state: BoardState, audience: Audience): BoardView =>
  BoardState.match(state, {
    Setup: ({ set }) => BoardView.cases.Setup.make({ set: summarizeSet(set) }),
    Picking: ({ table }) => BoardView.cases.Picking.make(onBoard(table)),
    Gifting: ({ table, cell }) =>
      BoardView.cases.Gifting.make({ ...onBoard(table), intro: introOf(table, cell) }),
    Bidding: (bidding) =>
      BoardView.cases.Bidding.make({
        ...onBoard(bidding.table),
        intro: introOf(bidding.table, bidding.cell),
        bidders: bidding.bids.map((bid) => bid.playerId),
        ...ownBid(bidding, audience),
        closesAt: bidding.closesAt,
      }),
    Reading: ({ table, cell, opensAt, lockouts }) =>
      BoardView.cases.Reading.make({
        ...onBoard(table),
        prompt: promptOf(table, cell),
        opensAt,
        lockouts,
        ...hostAnswer(table, cell, audience),
      }),
    Buzzing: ({ table, cell, closesAt, lockouts, attempts }) =>
      BoardView.cases.Buzzing.make({
        ...onBoard(table),
        prompt: promptOf(table, cell),
        closesAt,
        lockouts,
        attempts,
        ...hostAnswer(table, cell, audience),
      }),
    Answering: ({ table, cell, responderId, stake, solo, attempts }) =>
      BoardView.cases.Answering.make({
        ...onBoard(table),
        prompt: promptOf(table, cell),
        responderId,
        stake,
        solo,
        attempts,
        ...hostAnswer(table, cell, audience),
      }),
    Unanswered: ({ table, cell, attempts }) =>
      BoardView.cases.Unanswered.make({
        ...onBoard(table),
        prompt: promptOf(table, cell),
        attempts,
        ...hostAnswer(table, cell, audience),
      }),
    Revealed: ({ table, cell, attempts, heldUntil }) =>
      BoardView.cases.Revealed.make({
        ...onBoard(table),
        prompt: promptOf(table, cell),
        answer: answerOf(table, cell),
        attempts,
        ...(heldUntil === undefined ? {} : { heldUntil }),
      }),
    FinalWagers: (wagers) =>
      BoardView.cases.FinalWagers.make({
        language: wagers.table.set.locale,
        ...reviewOf(wagers.table.set, wagers.table.log),
        scores: wagers.table.scores,
        hostId: wagers.table.hostId,
        intro: { theme: finalOf(wagers.table).theme },
        finalists: wagers.finalists,
        wagered: wagers.wagers.map((entry) => entry.playerId),
        ...ownSubmission(wagers, audience),
        closesAt: wagers.closesAt,
      }),
    FinalAnswers: (answers) =>
      BoardView.cases.FinalAnswers.make({
        language: answers.table.set.locale,
        ...reviewOf(answers.table.set, answers.table.log),
        scores: answers.table.scores,
        hostId: answers.table.hostId,
        prompt: finalPrompt(answers.table),
        finalists: answers.finalists,
        answered: answers.responses.map((entry) => entry.playerId),
        ...ownSubmission(answers, audience),
        closesAt: answers.closesAt,
        ...finalHostAnswer(answers.table, audience),
      }),
    FinalJudging: (judging) =>
      BoardView.cases.FinalJudging.make({
        language: judging.table.set.locale,
        ...reviewOf(judging.table.set, judging.table.log),
        scores: judging.table.scores,
        hostId: judging.table.hostId,
        prompt: finalPrompt(judging.table),
        finalists: judging.finalists,
        verdicts: judging.verdicts,
        ...upcomingFor(judging, audience),
        ...ownSubmission(judging, audience),
        ...finalHostAnswer(judging.table, audience),
      }),
    GameOver: (over) =>
      BoardView.cases.GameOver.make({
        set: summarizeSet(over.set),
        hostId: over.hostId,
        standings: over.standings,
        final: over.final,
        ...reviewOf(over.set, over.log),
      }),
  });

export const projectPlayer = (state: BoardState, playerId: string): BoardView =>
  project(state, Audience.Player({ playerId }));

export const projectDisplay = (state: BoardState): BoardView => project(state, Audience.Display());
