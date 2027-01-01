import { Data } from "effect";
import { valueOf } from "../rules";
import { summarizeSet } from "../schema/question-set";
import {
  BoardState,
  type Bidding,
  type Cell,
  type Checking,
  type FinalAnswers,
  type FinalJudging,
  type FinalWagers,
  type Table,
  type Typing,
  type Voting,
} from "../schema/state";
import { finalOf, isPlayed, questionAt, themesOf, themeTitleAt, valueAt } from "../machine/table";
import { nextToJudge } from "../machine/final";
import {
  BoardView,
  type CellIntro,
  type Prompt,
  type PublicBoard,
  type Submission,
} from "./view-schema";

type Audience = Data.TaggedEnum<{
  Player: { readonly playerId: string };
  Display: {};
}>;
const Audience = Data.taggedEnum<Audience>();

/** A game stored before the choice existed had a host. */
export const isHosted = (table: Table) => table.hosted !== false;

// Only a host who presents judges; without one the creator plays and sees what everyone sees.
const isHostOf = (table: Table, audience: Audience) =>
  isHosted(table) && audience._tag === "Player" && audience.playerId === table.hostId;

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

const onBoard = (table: Table) => ({
  language: table.set.locale,
  board: publicBoard(table),
  scores: table.scores,
  hostId: table.hostId,
  hosted: isHosted(table),
  chooserId: table.chooserId,
});

const typedAnswerOf = (state: Typing | Checking | Voting) => ({
  ...onBoard(state.table),
  prompt: promptOf(state.table, state.cell),
  responderId: state.responderId,
  stake: state.stake,
  solo: state.solo,
  attempts: state.attempts,
});

const isVoter = (voters: ReadonlyArray<string>, audience: Audience) => {
  const playerId = viewerId(audience);
  return playerId !== null && voters.includes(playerId);
};

const voterAnswer = (state: Voting, audience: Audience) =>
  isVoter(state.voters, audience) ? { answer: answerOf(state.table, state.cell) } : {};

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

const finalBallotOf = (state: FinalJudging, audience: Audience) => {
  const ballot = state.ballot;
  if (ballot === undefined) return {};
  const answer = isVoter(ballot.voters, audience) ? { answer: finalOf(state.table).answer } : {};
  return {
    ballot: {
      playerId: ballot.playerId,
      response: ballot.response,
      voters: ballot.voters,
      voted: ballot.votes.map((vote) => vote.playerId),
      closesAt: ballot.closesAt,
      ...answer,
    },
  };
};

const finalChecking = (state: FinalJudging) =>
  state.requestIds === undefined || state.requestIds.length === 0 ? {} : { checking: true };

const upcomingFor = (state: FinalJudging, audience: Audience) => {
  const next = nextToJudge(state);
  if (next === undefined || !isHostOf(state.table, audience)) return {};
  return { upcoming: submissionOf(state, next) };
};

const project = (state: BoardState, audience: Audience): BoardView =>
  BoardState.match(state, {
    Setup: ({ set, host }) =>
      BoardView.cases.Setup.make({ set: summarizeSet(set), host: host ?? "person" }),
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
    Typing: (typing) =>
      BoardView.cases.Typing.make({ ...typedAnswerOf(typing), closesAt: typing.closesAt }),
    Checking: (checking) =>
      BoardView.cases.Checking.make({ ...typedAnswerOf(checking), response: checking.response }),
    Voting: (voting) =>
      BoardView.cases.Voting.make({
        ...typedAnswerOf(voting),
        response: voting.response,
        voters: voting.voters,
        voted: voting.votes.map((vote) => vote.playerId),
        closesAt: voting.closesAt,
        ...voterAnswer(voting, audience),
      }),
    Unanswered: ({ table, cell, attempts }) =>
      BoardView.cases.Unanswered.make({
        ...onBoard(table),
        prompt: promptOf(table, cell),
        attempts,
        ...hostAnswer(table, cell, audience),
      }),
    Revealed: ({ table, cell, attempts, verdict, holdsUntil }) =>
      BoardView.cases.Revealed.make({
        ...onBoard(table),
        prompt: promptOf(table, cell),
        answer: answerOf(table, cell),
        attempts,
        ...(verdict === undefined ? {} : { verdict }),
        ...(holdsUntil === undefined ? {} : { holdsUntil }),
      }),
    FinalWagers: (wagers) =>
      BoardView.cases.FinalWagers.make({
        language: wagers.table.set.locale,
        scores: wagers.table.scores,
        hostId: wagers.table.hostId,
        hosted: isHosted(wagers.table),
        intro: { theme: finalOf(wagers.table).theme },
        finalists: wagers.finalists,
        wagered: wagers.wagers.map((entry) => entry.playerId),
        ...ownSubmission(wagers, audience),
        closesAt: wagers.closesAt,
      }),
    FinalAnswers: (answers) =>
      BoardView.cases.FinalAnswers.make({
        language: answers.table.set.locale,
        scores: answers.table.scores,
        hostId: answers.table.hostId,
        hosted: isHosted(answers.table),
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
        scores: judging.table.scores,
        hostId: judging.table.hostId,
        hosted: isHosted(judging.table),
        prompt: finalPrompt(judging.table),
        finalists: judging.finalists,
        verdicts: judging.verdicts,
        ...finalChecking(judging),
        ...finalBallotOf(judging, audience),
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
      }),
  });

type TypedAnswerView = Extract<BoardView, { readonly _tag: "Typing" | "Checking" | "Voting" }>;

/**
 * A typed-answer moment drawn as the spoken one: someone is answering for a stake. The phone and
 * the TV use it until they draw typing, checking and voting as their own moments.
 */
export const asAnsweringView = (view: TypedAnswerView) =>
  BoardView.cases.Answering.make({
    language: view.language,
    board: view.board,
    scores: view.scores,
    hostId: view.hostId,
    hosted: view.hosted,
    chooserId: view.chooserId,
    prompt: view.prompt,
    responderId: view.responderId,
    stake: view.stake,
    solo: view.solo,
    attempts: view.attempts,
  });

export const projectPlayer = (state: BoardState, playerId: string): BoardView =>
  project(state, Audience.Player({ playerId }));

export const projectDisplay = (state: BoardState): BoardView => project(state, Audience.Display());
