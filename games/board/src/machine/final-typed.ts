import { Result } from "effect";
import {
  cancel,
  reject,
  schedule,
  stepWithRequests,
  type GameContext,
  type JudgeRequest,
  type TimerCommand,
} from "@partyround/game-sdk";
import { JUDGE_TIMEOUT_MS, JUDGE_TIMER_ID, VOTE_TIMER_ID, VOTE_WINDOW_MS } from "../rules";
import { BoardAction } from "../schema/action";
import { BoardEvent } from "../schema/event";
import { BoardState, type FinalJudging, type JudgeCall } from "../schema/state";
import { matchesAnswer } from "./answer-match";
import { endGame, finalResultOf, NO_WAGER } from "./final";
import { addPoints, finalOf, isHosted, type BoardTransition } from "./table";
import { isAccepted, rejectVoter, tallyOf } from "./typed-answer";

type Timers = ReadonlyArray<TimerCommand<BoardAction>>;
type Events = ReadonlyArray<BoardEvent>;

const FINAL_REQUEST_PREFIX = "final:";

const requestIdOf = (playerId: string) => `${FINAL_REQUEST_PREFIX}${playerId}`;

const playerOfRequest = (id: string) => id.slice(FINAL_REQUEST_PREFIX.length);

const responseOf = (state: FinalJudging, playerId: string) =>
  state.responses.find((entry) => entry.playerId === playerId)?.response ?? "";

/** A finalist's answer settled: right wins the wager, wrong loses it. */
const settleFinal = (state: FinalJudging, playerId: string, correct: boolean) => {
  const risked = state.wagers.find((entry) => entry.playerId === playerId)?.wager ?? NO_WAGER;
  const points = correct ? risked : -risked;
  const verdict = { playerId, response: responseOf(state, playerId), wager: risked, correct };
  return {
    state: BoardState.cases.FinalJudging.make({
      ...state,
      table: addPoints(state.table, playerId, points),
      verdicts: [...state.verdicts, verdict],
    }),
    event: BoardEvent.cases.FinalJudged.make({ playerId, correct, points }),
  };
};

// A host judges the final aloud; these steps belong to a game without one.
const hostedFinal = (state: FinalJudging) =>
  isHosted(state.table) ? reject("WrongPhase", "The host judges this final") : undefined;

const withTimers = (transition: BoardTransition, timers: Timers): BoardTransition =>
  Result.map(transition, (next) => ({ ...next, timers: [...timers, ...next.timers] }));

const openBallot = (
  state: FinalJudging,
  playerId: string,
  rest: ReadonlyArray<string>,
  context: GameContext,
  events: Events,
  timers: Timers,
): BoardTransition => {
  const voters = state.table.order.filter((voter) => voter !== playerId);
  const closesAt = context.now + VOTE_WINDOW_MS;
  const closed = BoardAction.cases.VotesClosed.make({ at: closesAt });
  const ballot = { playerId, response: responseOf(state, playerId), voters, votes: [], closesAt };
  const opened = BoardEvent.cases.VoteOpened.make({ playerId, voters, closesAt });
  return stepWithRequests(
    BoardState.cases.FinalJudging.make({ ...state, undecided: rest, ballot }),
    [...events, opened],
    [...timers, schedule(VOTE_TIMER_ID, closesAt, closed)],
    [],
  );
};

/**
 * What comes after a verdict: every answer settled ends the game; otherwise the judge is still
 * out, or the next answer it was unsure of goes to the vote.
 */
const proceed = (
  state: FinalJudging,
  context: GameContext,
  events: Events,
  timers: Timers,
): BoardTransition => {
  if (state.verdicts.length === state.finalists.length) {
    const ended = endGame(state.table, finalResultOf(state, state.verdicts), events);
    return withTimers(ended, timers);
  }
  const waiting = state.ballot !== undefined || (state.requestIds ?? []).length > 0;
  const [next, ...rest] = state.undecided ?? [];
  if (waiting || next === undefined) return stepWithRequests(state, events, timers, []);
  return openBallot(state, next, rest, context, events, timers);
};

const judgeRequestOf = (state: FinalJudging, playerId: string): JudgeRequest => {
  const final = finalOf(state.table);
  return {
    id: requestIdOf(playerId),
    question: final.question,
    answer: final.answer,
    aliases: final.aliases ?? [],
    response: responseOf(state, playerId),
    locale: state.table.set.locale,
  };
};

/**
 * Every final answer checked without a host: matches and empty answers settle at once, the rest
 * go to the AI judge together, and those it is unsure of go to the vote one at a time.
 */
export const judgeFinalAnswers = (
  judging: FinalJudging,
  context: GameContext,
  events: Events,
  timers: Timers,
): BoardTransition => {
  const final = finalOf(judging.table);
  let state = judging;
  const settled: Array<BoardEvent> = [...events];
  const unsettled: Array<string> = [];
  for (const playerId of judging.finalists) {
    const response = responseOf(judging, playerId);
    if (matchesAnswer(response, final.answer, final.aliases) || response.trim() === "") {
      const result = settleFinal(state, playerId, response.trim() !== "");
      state = result.state;
      settled.push(result.event);
    } else {
      unsettled.push(playerId);
    }
  }
  if (unsettled.length === 0) return proceed(state, context, settled, timers);
  const judgeClosesAt = context.now + JUDGE_TIMEOUT_MS;
  const timedOut = BoardAction.cases.JudgeTimedOut.make({ at: judgeClosesAt });
  const asking = BoardState.cases.FinalJudging.make({
    ...state,
    requestIds: unsettled.map(requestIdOf),
    judgeClosesAt,
    undecided: [],
  });
  return stepWithRequests(
    asking,
    settled,
    [...timers, schedule(JUDGE_TIMER_ID, judgeClosesAt, timedOut)],
    unsettled.map((playerId) => judgeRequestOf(asking, playerId)),
  );
};

export const finalJudgeAnswered = (
  state: FinalJudging,
  id: string,
  verdict: JudgeCall,
  context: GameContext,
): BoardTransition => {
  const hosted = hostedFinal(state);
  if (hosted !== undefined) return hosted;
  const open = state.requestIds ?? [];
  if (!open.includes(id)) return reject("Invalid", "A verdict for another answer");
  const requestIds = open.filter((requestId) => requestId !== id);
  const timers = requestIds.length === 0 ? [cancel<BoardAction>(JUDGE_TIMER_ID)] : [];
  const playerId = playerOfRequest(id);
  const waiting = BoardState.cases.FinalJudging.make({ ...state, requestIds });
  if (verdict === "unsure") {
    const undecided = [...(state.undecided ?? []), playerId];
    const queued = BoardState.cases.FinalJudging.make({ ...waiting, undecided });
    return proceed(queued, context, [], timers);
  }
  const result = settleFinal(waiting, playerId, verdict === "yes");
  return proceed(result.state, context, [result.event], timers);
};

/** The judge did not answer in time: the answers it still had go to the vote. */
export const finalJudgeTimedOut = (
  state: FinalJudging,
  at: number,
  context: GameContext,
): BoardTransition => {
  const hosted = hostedFinal(state);
  if (hosted !== undefined) return hosted;
  if (at !== state.judgeClosesAt) return reject("Invalid", "A stale judge timer fired");
  const late = (state.requestIds ?? []).map(playerOfRequest);
  const undecided = [...(state.undecided ?? []), ...late];
  const queued = BoardState.cases.FinalJudging.make({ ...state, requestIds: [], undecided });
  return proceed(queued, context, [], []);
};

const closeBallot = (
  state: FinalJudging,
  context: GameContext,
  events: Events,
  timers: Timers,
): BoardTransition => {
  const ballot = state.ballot;
  if (ballot === undefined) return reject("WrongPhase", "No final answer is being voted on");
  const { ballot: _closed, ...rest } = state;
  const voted = BoardState.cases.FinalJudging.make(rest);
  const result = settleFinal(voted, ballot.playerId, isAccepted(tallyOf(ballot.votes)));
  return proceed(result.state, context, [...events, result.event], timers);
};

export const finalVote = (
  state: FinalJudging,
  playerId: string,
  accept: boolean,
  context: GameContext,
): BoardTransition => {
  const hosted = hostedFinal(state);
  if (hosted !== undefined) return hosted;
  const ballot = state.ballot;
  if (ballot === undefined) return reject("WrongPhase", "No final answer is being voted on");
  const rejection = rejectVoter(ballot.voters, ballot.votes, playerId);
  if (rejection !== undefined) return rejection;
  const votes = [...ballot.votes, { playerId, accept }];
  const cast = BoardEvent.cases.VoteCast.make({ playerId });
  const voting = BoardState.cases.FinalJudging.make({ ...state, ballot: { ...ballot, votes } });
  if (votes.length < ballot.voters.length) return stepWithRequests(voting, [cast], [], []);
  return closeBallot(voting, context, [cast], [cancel<BoardAction>(VOTE_TIMER_ID)]);
};

export const finalVotesClosed = (
  state: FinalJudging,
  at: number,
  context: GameContext,
): BoardTransition => {
  const hosted = hostedFinal(state);
  if (hosted !== undefined) return hosted;
  if (at !== state.ballot?.closesAt) return reject("Invalid", "A stale vote timer fired");
  return closeBallot(state, context, [], []);
};
