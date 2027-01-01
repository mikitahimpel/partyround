import {
  cancel,
  reject,
  schedule,
  stepWithRequests,
  type GameContext,
  type JudgeRequest,
  type TimerCommand,
} from "@partyround/game-sdk";
import {
  ANSWER_TIMER_ID,
  ANSWER_WINDOW_MS,
  JUDGE_TIMEOUT_MS,
  JUDGE_TIMER_ID,
  VOTE_TIMER_ID,
  VOTE_WINDOW_MS,
} from "../rules";
import { BoardAction } from "../schema/action";
import { BoardEvent } from "../schema/event";
import {
  BoardState,
  type Attempt,
  type Cell,
  type Checking,
  type JudgeCall,
  type Table,
  type Tally,
  type Typing,
  type VerdictSource,
  type Vote,
  type Voting,
} from "../schema/state";
import { matchesAnswer } from "./answer-match";
import { everyoneTried, openBuzzers, revealOnTable } from "./question";
import { addPoints, questionAt, type BoardTransition } from "./table";

type Timers = ReadonlyArray<TimerCommand<BoardAction>>;
type Events = ReadonlyArray<BoardEvent>;

/** Who is answering what, for how much: shared by typing, checking and voting. */
interface TypedAnswer {
  readonly table: Table;
  readonly cell: Cell;
  readonly responderId: string;
  readonly stake: number;
  readonly solo: boolean;
  readonly attempts: ReadonlyArray<Attempt>;
}

const typedAnswerOf = (state: TypedAnswer): TypedAnswer => ({
  table: state.table,
  cell: state.cell,
  responderId: state.responderId,
  stake: state.stake,
  solo: state.solo,
  attempts: state.attempts,
});

/** The responder types the answer on the phone while the clock runs. */
export const startTyping = (
  answer: TypedAnswer,
  context: GameContext,
  events: Events,
  timers: Timers = [],
): BoardTransition => {
  const closesAt = context.now + ANSWER_WINDOW_MS;
  const closed = BoardAction.cases.AnswerClosed.make({ at: closesAt });
  return stepWithRequests(
    BoardState.cases.Typing.make({ ...answer, closesAt }),
    events,
    [...timers, schedule(ANSWER_TIMER_ID, closesAt, closed)],
    [],
  );
};

/**
 * The typed answer is settled: right earns the stake and the board, wrong costs it and, on a
 * buzzer question, gives the players who have not tried their turn.
 */
const settle = (
  answer: TypedAnswer,
  response: string,
  correct: boolean,
  by: VerdictSource,
  context: GameContext,
  events: Events,
  timers: Timers,
  tally?: Tally,
): BoardTransition => {
  const playerId = answer.responderId;
  const points = correct ? answer.stake : -answer.stake;
  const scored = addPoints(answer.table, playerId, points);
  const attempts = [...answer.attempts, { playerId, points }];
  const checked = BoardEvent.cases.AnswerChecked.make({ playerId, correct, by, points });
  const verdict = { playerId, response, correct, by, ...(tally === undefined ? {} : { tally }) };
  const settled = [...events, checked];
  if (correct) {
    const table = { ...scored, chooserId: playerId };
    return revealOnTable(table, answer.cell, attempts, settled, context, timers, verdict);
  }
  if (answer.solo || everyoneTried(scored, attempts)) {
    return revealOnTable(scored, answer.cell, attempts, settled, context, timers, verdict);
  }
  return openBuzzers(scored, answer.cell, [], attempts, context, settled, timers);
};

const requestIdOf = (answer: TypedAnswer) =>
  [
    answer.table.round,
    answer.cell.theme,
    answer.cell.row,
    answer.responderId,
    answer.attempts.length,
  ].join(":");

const judgeRequestOf = (answer: TypedAnswer, id: string, response: string): JudgeRequest => {
  const question = questionAt(answer.table, answer.cell);
  return {
    id,
    question: question?.question ?? "",
    answer: question?.answer ?? "",
    aliases: question?.aliases ?? [],
    response,
    locale: answer.table.set.locale,
  };
};

// A match settles at once; an empty answer is wrong; anything else goes to the AI judge.
const check = (
  answer: TypedAnswer,
  response: string,
  context: GameContext,
  events: Events,
  timers: Timers,
): BoardTransition => {
  const question = questionAt(answer.table, answer.cell);
  if (matchesAnswer(response, question?.answer ?? "", question?.aliases)) {
    return settle(answer, response, true, "match", context, events, timers);
  }
  if (response.trim() === "") {
    return settle(answer, response, false, "match", context, events, timers);
  }
  const requestId = requestIdOf(answer);
  const closesAt = context.now + JUDGE_TIMEOUT_MS;
  const timedOut = BoardAction.cases.JudgeTimedOut.make({ at: closesAt });
  return stepWithRequests(
    BoardState.cases.Checking.make({ ...answer, response, requestId, closesAt }),
    events,
    [...timers, schedule(JUDGE_TIMER_ID, closesAt, timedOut)],
    [judgeRequestOf(answer, requestId, response)],
  );
};

export const submitAnswer = (
  state: Typing,
  playerId: string,
  text: string,
  context: GameContext,
): BoardTransition => {
  if (playerId !== state.responderId) return reject("NotYourTurn", "Someone else is answering");
  const submitted = BoardEvent.cases.AnswerSubmitted.make({ playerId, response: text });
  return check(
    typedAnswerOf(state),
    text,
    context,
    [submitted],
    [cancel<BoardAction>(ANSWER_TIMER_ID)],
  );
};

/** Time is up: whatever was not sent counts as no answer. */
export const answerClosed = (state: Typing, at: number, context: GameContext): BoardTransition => {
  if (at !== state.closesAt) return reject("Invalid", "A stale answer timer fired");
  return check(typedAnswerOf(state), "", context, [], []);
};

// Everyone who plays and is not answering votes.
const votersFor = (answer: TypedAnswer) =>
  answer.table.order.filter((playerId) => playerId !== answer.responderId);

const openVote = (state: Checking, context: GameContext, timers: Timers): BoardTransition => {
  const voters = votersFor(state);
  const closesAt = context.now + VOTE_WINDOW_MS;
  const closed = BoardAction.cases.VotesClosed.make({ at: closesAt });
  const voting = BoardState.cases.Voting.make({
    ...typedAnswerOf(state),
    response: state.response,
    voters,
    votes: [],
    closesAt,
  });
  const opened = BoardEvent.cases.VoteOpened.make({
    playerId: state.responderId,
    voters,
    closesAt,
  });
  return stepWithRequests(
    voting,
    [opened],
    [...timers, schedule(VOTE_TIMER_ID, closesAt, closed)],
    [],
  );
};

export const judgeAnswered = (
  state: Checking,
  id: string,
  verdict: JudgeCall,
  context: GameContext,
): BoardTransition => {
  if (id !== state.requestId) return reject("Invalid", "A verdict for another answer");
  const timers = [cancel<BoardAction>(JUDGE_TIMER_ID)];
  if (verdict === "unsure") return openVote(state, context, timers);
  const correct = verdict === "yes";
  return settle(typedAnswerOf(state), state.response, correct, "ai", context, [], timers);
};

/** The judge did not answer in time: the table decides. */
export const judgeTimedOut = (
  state: Checking,
  at: number,
  context: GameContext,
): BoardTransition => {
  if (at !== state.closesAt) return reject("Invalid", "A stale judge timer fired");
  return openVote(state, context, []);
};

/** The answer stands unless a strict majority of the votes cast says no. */
export const tallyOf = (votes: ReadonlyArray<Vote>): Tally => ({
  accept: votes.filter((vote) => vote.accept).length,
  reject: votes.filter((vote) => !vote.accept).length,
});

export const isAccepted = (tally: Tally) => tally.reject <= tally.accept;

const closeVote = (
  state: Voting,
  context: GameContext,
  events: Events,
  timers: Timers,
): BoardTransition => {
  const tally = tallyOf(state.votes);
  const correct = isAccepted(tally);
  const answer = typedAnswerOf(state);
  return settle(answer, state.response, correct, "vote", context, events, timers, tally);
};

export const rejectVoter = (
  voters: ReadonlyArray<string>,
  votes: ReadonlyArray<Vote>,
  playerId: string,
) => {
  if (!voters.includes(playerId)) return reject("NotYourTurn", "You do not vote on this answer");
  if (votes.some((vote) => vote.playerId === playerId)) {
    return reject("AlreadyDone", "You already voted");
  }
  return undefined;
};

export const vote = (
  state: Voting,
  playerId: string,
  accept: boolean,
  context: GameContext,
): BoardTransition => {
  const rejection = rejectVoter(state.voters, state.votes, playerId);
  if (rejection !== undefined) return rejection;
  const voting = BoardState.cases.Voting.make({
    ...state,
    votes: [...state.votes, { playerId, accept }],
  });
  const cast = BoardEvent.cases.VoteCast.make({ playerId });
  if (voting.votes.length < voting.voters.length) {
    return stepWithRequests(voting, [cast], [], []);
  }
  return closeVote(voting, context, [cast], [cancel<BoardAction>(VOTE_TIMER_ID)]);
};

export const votesClosed = (state: Voting, at: number, context: GameContext): BoardTransition => {
  if (at !== state.closesAt) return reject("Invalid", "A stale vote timer fired");
  return closeVote(state, context, [], []);
};
