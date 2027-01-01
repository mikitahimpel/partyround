import {
  cancel,
  reject,
  schedule,
  step,
  type GameContext,
  type TimerCommand,
} from "@partyround/game-sdk";
import {
  FINAL_ANSWER_TIMER_ID,
  FINAL_ANSWER_WINDOW_MS,
  FINAL_WAGER_WINDOW_MS,
  WAGER_TIMER_ID,
} from "../rules";
import { BoardAction } from "../schema/action";
import { BoardEvent } from "../schema/event";
import {
  BoardState,
  type FinalAnswers,
  type FinalJudging,
  type FinalResponse,
  type FinalResult,
  type FinalWagers,
  type Table,
  type Verdict,
  type Wager,
} from "../schema/state";
import { judgeFinalAnswers } from "./final-typed";
import {
  addPoints,
  fewestPointsFirst,
  finalOf,
  isHosted,
  rankStandings,
  scoreOf,
  type BoardTransition,
} from "./table";

/** The game ends with everyone ranked by points; the final's answers stay on record. */
export const endGame = (
  table: Table,
  final: FinalResult | null,
  events: ReadonlyArray<BoardEvent>,
): BoardTransition => {
  const standings = rankStandings(table.scores);
  return step(
    BoardState.cases.GameOver.make({ set: table.set, hostId: table.hostId, standings, final }),
    [...events, BoardEvent.cases.GameEnded.make({ standings })],
  );
};

// Only players with points play the final. They are judged from the fewest points up, so the
// leader's answer comes last.
const finalistsOf = (table: Table) =>
  fewestPointsFirst(table.scores)
    .filter((score) => score.points > 0)
    .map((score) => score.playerId);

export const startFinal = (table: Table, context: GameContext): BoardTransition => {
  const finalists = finalistsOf(table);
  if (finalists.length === 0) return endGame(table, null, []);
  const closesAt = context.now + FINAL_WAGER_WINDOW_MS;
  const closed = BoardAction.cases.WagersClosed.make({ at: closesAt });
  return step(
    BoardState.cases.FinalWagers.make({ table, finalists, wagers: [], closesAt }),
    [BoardEvent.cases.FinalStarted.make({ finalists })],
    [schedule(WAGER_TIMER_ID, closesAt, closed)],
  );
};

const rejectFinalist = (
  finalists: ReadonlyArray<string>,
  done: ReadonlyArray<{ readonly playerId: string }>,
  playerId: string,
) => {
  if (!finalists.includes(playerId)) {
    return reject("NotYourTurn", "Only players with points play the final");
  }
  if (done.some((entry) => entry.playerId === playerId)) {
    return reject("AlreadyDone", "You already sent yours");
  }
  return undefined;
};

// A finalist who sends no wager in time risks nothing.
export const NO_WAGER = 0;

const everyWager = (state: FinalWagers): ReadonlyArray<Wager> =>
  state.finalists.map((playerId) => ({
    playerId,
    wager: state.wagers.find((wager) => wager.playerId === playerId)?.wager ?? NO_WAGER,
  }));

const openFinalAnswers = (
  state: FinalWagers,
  events: ReadonlyArray<BoardEvent>,
  context: GameContext,
): BoardTransition => {
  const closesAt = context.now + FINAL_ANSWER_WINDOW_MS;
  const closed = BoardAction.cases.FinalAnswersClosed.make({ at: closesAt });
  const answers = BoardState.cases.FinalAnswers.make({
    table: state.table,
    finalists: state.finalists,
    wagers: everyWager(state),
    responses: [],
    closesAt,
  });
  return step(answers, events, [
    cancel(WAGER_TIMER_ID),
    schedule(FINAL_ANSWER_TIMER_ID, closesAt, closed),
  ]);
};

export const wager = (
  state: FinalWagers,
  playerId: string,
  amount: number,
  context: GameContext,
): BoardTransition => {
  const rejection = rejectFinalist(state.finalists, state.wagers, playerId);
  if (rejection !== undefined) return rejection;
  const score = scoreOf(state.table, playerId);
  if (amount > score) return reject("Invalid", `Wager at most ${score}`);
  const wagers = [...state.wagers, { playerId, wager: amount }];
  const wagered = BoardState.cases.FinalWagers.make({ ...state, wagers });
  const events = [BoardEvent.cases.Wagered.make({ playerId })];
  if (wagers.length === state.finalists.length) return openFinalAnswers(wagered, events, context);
  return step(wagered, events);
};

export const wagersClosed = (
  state: FinalWagers,
  at: number,
  context: GameContext,
): BoardTransition => {
  if (at !== state.closesAt) return reject("Invalid", "A stale wager timer fired");
  return openFinalAnswers(state, [], context);
};

// A finalist who writes nothing in time is judged on an empty answer.
const NO_RESPONSE = "";

const everyResponse = (state: FinalAnswers): ReadonlyArray<FinalResponse> =>
  state.finalists.map((playerId) => ({
    playerId,
    response:
      state.responses.find((response) => response.playerId === playerId)?.response ?? NO_RESPONSE,
  }));

// A host reads the answers out and judges them; without one the game checks them itself.
const startJudging = (
  state: FinalAnswers,
  context: GameContext,
  events: ReadonlyArray<BoardEvent>,
  timers: ReadonlyArray<TimerCommand<BoardAction>>,
): BoardTransition => {
  const judging = BoardState.cases.FinalJudging.make({
    table: state.table,
    finalists: state.finalists,
    wagers: state.wagers,
    responses: everyResponse(state),
    verdicts: [],
  });
  if (!isHosted(state.table)) return judgeFinalAnswers(judging, context, events, timers);
  return step(judging, events, timers);
};

export const answerFinal = (
  state: FinalAnswers,
  playerId: string,
  response: string,
  context: GameContext,
): BoardTransition => {
  const rejection = rejectFinalist(state.finalists, state.responses, playerId);
  if (rejection !== undefined) return rejection;
  const responses = [...state.responses, { playerId, response }];
  const answered = BoardState.cases.FinalAnswers.make({ ...state, responses });
  const events = [BoardEvent.cases.FinalAnswered.make({ playerId })];
  if (responses.length === state.finalists.length) {
    return startJudging(answered, context, events, [cancel(FINAL_ANSWER_TIMER_ID)]);
  }
  return step(answered, events);
};

export const finalAnswersClosed = (
  state: FinalAnswers,
  at: number,
  context: GameContext,
): BoardTransition => {
  if (at !== state.closesAt) return reject("Invalid", "A stale answer timer fired");
  return startJudging(state, context, [], []);
};

/** The finalist the host judges next, in the order they were seated for the final. */
export const nextToJudge = (state: FinalJudging): string | undefined =>
  state.finalists[state.verdicts.length];

export const finalResultOf = (
  state: FinalJudging,
  verdicts: ReadonlyArray<Verdict>,
): FinalResult => {
  const final = finalOf(state.table);
  return { theme: final.theme, question: final.question, answer: final.answer, verdicts };
};

/** A right final answer wins the wager; a wrong one loses it. */
export const judgeFinal = (state: FinalJudging, correct: boolean): BoardTransition => {
  const playerId = nextToJudge(state);
  if (playerId === undefined) return reject("AlreadyDone", "Every final answer is judged");
  const risked = state.wagers.find((entry) => entry.playerId === playerId)?.wager ?? NO_WAGER;
  const response =
    state.responses.find((entry) => entry.playerId === playerId)?.response ?? NO_RESPONSE;
  const points = correct ? risked : -risked;
  const table = addPoints(state.table, playerId, points);
  const verdicts = [...state.verdicts, { playerId, response, wager: risked, correct }];
  const judged = BoardEvent.cases.FinalJudged.make({ playerId, correct, points });
  if (verdicts.length === state.finalists.length) {
    return endGame(table, finalResultOf(state, verdicts), [judged]);
  }
  return step(BoardState.cases.FinalJudging.make({ ...state, table, verdicts }), [judged]);
};
