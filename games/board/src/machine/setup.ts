import { reject, seededRandom, step, type GameContext } from "@partyround/game-sdk";
import { MAX_CONTESTANTS, MIN_CONTESTANTS } from "../rules";
import { builtInSet } from "../sets";
import type { BoardConfig } from "../schema/config";
import { BoardEvent } from "../schema/event";
import { summarizeSet, type QuestionSet } from "../schema/question-set";
import { BoardState, type GameOver, type HostMode, type Setup, type Table } from "../schema/state";
import { offerBoard } from "./picking";
import { zeroScores, type BoardTransition } from "./table";

const DEFAULT_LOCALE = "en";
const FIRST_ROUND = 1;

// A Russian room opens on the Russian set: the room's language picks the built-in set.
export const initialState = (config: BoardConfig): BoardState =>
  BoardState.cases.Setup.make({
    set: builtInSet(config.locale ?? config.language ?? DEFAULT_LOCALE),
  });

// A pack's round settings may say who judges; otherwise the choice made so far stands.
export const pickSet = (state: Setup, set: QuestionSet, host?: HostMode): BoardTransition =>
  step(BoardState.cases.Setup.make({ ...state, set, ...(host === undefined ? {} : { host }) }), [
    BoardEvent.cases.SetPicked.make({ set: summarizeSet(set) }),
  ]);

export const setHost = (state: Setup, host: HostMode): BoardTransition =>
  step(BoardState.cases.Setup.make({ ...state, host }), [
    BoardEvent.cases.HostChosen.make({ host }),
  ]);

const rejectContestantCount = (contestants: ReadonlyArray<string>) => {
  if (contestants.length < MIN_CONTESTANTS) {
    return reject("NotEnoughPlayers", `The board needs ${MIN_CONTESTANTS} players and a host`);
  }
  if (contestants.length > MAX_CONTESTANTS) {
    return reject("Invalid", `The board takes at most ${MAX_CONTESTANTS} players and a host`);
  }
  return undefined;
};

/** The first pick goes to a contestant drawn from the room's seed. */
const firstChooser = (contestants: ReadonlyArray<string>, seed: number) => {
  const index = Math.floor(seededRandom(seed)() * contestants.length);
  return contestants[index] ?? contestants[0] ?? "";
};

// The host presents and judges; everyone else online when the host begins plays. Without a host
// the creator plays too.
export const begin = (state: Setup, hostId: string, context: GameContext): BoardTransition => {
  const hosted = state.host !== "none";
  const contestants = hosted
    ? context.players.filter((playerId) => playerId !== hostId)
    : context.players;
  const rejection = rejectContestantCount(contestants);
  if (rejection !== undefined) return rejection;
  const chooserId = firstChooser(contestants, context.seed);
  const table: Table = {
    set: state.set,
    hostId,
    hosted,
    order: contestants,
    scores: zeroScores(contestants),
    round: FIRST_ROUND,
    played: [],
    chooserId,
  };
  const began = BoardEvent.cases.GameBegan.make({ contestants: contestants.length, chooserId });
  return offerBoard(table, [began], context);
};

export const playAgain = (state: GameOver): BoardTransition =>
  step(BoardState.cases.Setup.make({ set: state.set }), [BoardEvent.cases.GameReset.make({})]);
