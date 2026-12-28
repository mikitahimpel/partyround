import { pictureFor, summarizeDeck } from "../schema/deck";
import type {
  Lock,
  Revealing,
  Round,
  RoundOver,
  Sending,
  SignalState,
  Table,
} from "../schema/state";
import { SignalState as SignalStateSchema } from "../schema/state";
import { targetWord, totalRounds } from "../machine/deal";
import type { PendingLock, PublicRound, SignalView, Viewer } from "./view-schema";

type Audience =
  | { readonly _tag: "Player"; readonly playerId: string }
  | { readonly _tag: "Display" };

const publicRound = (table: Table, round: Round): PublicRound => ({
  number: round.number,
  totalRounds: totalRounds(table),
  senderId: round.senderId,
  candidates: round.candidates,
  grid: round.grid,
});

const ownLock = (locks: ReadonlyArray<Lock>, playerId: string) =>
  locks.find((lock) => lock.playerId === playerId) ?? null;

const viewerOf = (state: Sending | Revealing, audience: Audience): Viewer => {
  if (audience._tag === "Display") return { _tag: "Watcher" };
  if (audience.playerId === state.round.senderId) {
    return { _tag: "Sender", targetIndex: state.round.targetIndex };
  }
  const locks = state._tag === "Revealing" ? state.locks : [];
  return { _tag: "Guesser", lock: ownLock(locks, audience.playerId) };
};

const pendingLock = (lock: Lock): PendingLock => ({
  playerId: lock.playerId,
  afterClue: lock.afterClue,
});

const visibleClues = (state: Revealing, viewer: Viewer) =>
  viewer._tag === "Sender" ? state.clues : state.clues.slice(0, state.shown);

const projectRevealing = (state: Revealing, audience: Audience): SignalView => {
  const viewer = viewerOf(state, audience);
  return {
    _tag: "Revealing",
    round: publicRound(state.table, state.round),
    scores: state.table.scores,
    clues: visibleClues(state, viewer),
    shown: state.shown,
    locks: state.locks.map(pendingLock),
    nextClueAt: state.nextClueAt,
    viewer,
  };
};

// The target's picture appears only once the round is over, like the target itself.
const targetImageOf = (state: RoundOver) => {
  const image = pictureFor(state.table.deck, targetWord(state.round));
  return image === undefined ? {} : { targetImage: image };
};

const project = (state: SignalState, audience: Audience): SignalView =>
  SignalStateSchema.match(state, {
    Choosing: (choosing): SignalView => ({
      _tag: "Choosing",
      deck: summarizeDeck(choosing.deck),
      cycles: choosing.cycles,
    }),
    Sending: (sending): SignalView => ({
      _tag: "Sending",
      round: publicRound(sending.table, sending.round),
      scores: sending.table.scores,
      deadline: sending.deadline,
      viewer: viewerOf(sending, audience),
    }),
    Revealing: (revealing): SignalView => projectRevealing(revealing, audience),
    RoundOver: (over): SignalView => ({
      _tag: "RoundOver",
      round: publicRound(over.table, over.round),
      scores: over.table.scores,
      targetIndex: over.round.targetIndex,
      ...targetImageOf(over),
      clues: over.clues,
      locks: over.locks,
      awards: over.awards,
    }),
    GameOver: (over): SignalView => ({
      _tag: "GameOver",
      deck: summarizeDeck(over.deck),
      standings: over.standings,
    }),
  });

export const projectPlayer = (state: SignalState, playerId: string): SignalView =>
  project(state, { _tag: "Player", playerId });

export const projectDisplay = (state: SignalState): SignalView =>
  project(state, { _tag: "Display" });
