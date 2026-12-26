import { Array as Arr, Order } from "effect";
import { defineClient, findSeat, type ClientContext } from "@partyround/game-core";
import { Signal } from "../definition";
import type { Award, Lock, Score, Standing } from "../schema/state";
import {
  SignalView as SignalViewSchema,
  Viewer as ViewerSchema,
  type PendingLock,
  type PublicRound,
  type SignalView,
  type Viewer,
} from "../view/view-schema";
import {
  SignalModel,
  SignalRole,
  type LockMark,
  type Person,
  type RevealedLock,
  type RoundInfo,
  type ScoreLine,
} from "./model";

const personOf = (context: ClientContext, playerId: string): Person => ({
  id: playerId,
  name: findSeat(context.seats, playerId)?.name ?? playerId,
  isYou: playerId === context.viewer,
});

const byPointsDescending = Order.mapInput(
  Order.flip(Order.Number),
  (line: ScoreLine) => line.points,
);

const scoreLines = (context: ClientContext, scores: ReadonlyArray<Score | Award>) =>
  Arr.sort(
    scores.map((score) => ({ player: personOf(context, score.playerId), points: score.points })),
    byPointsDescending,
  );

const roundInfo = (
  context: ClientContext,
  round: PublicRound,
  scores: ReadonlyArray<Score>,
): RoundInfo => ({
  number: round.number,
  totalRounds: round.totalRounds,
  sender: personOf(context, round.senderId),
  candidates: round.candidates,
  grid: round.grid,
  scores: scoreLines(context, scores),
});

const ownLock = (lock: Lock | null) =>
  lock === null ? null : { candidateIndex: lock.candidateIndex, afterClue: lock.afterClue };

const roleOf = (viewer: Viewer): SignalRole =>
  ViewerSchema.match(viewer, {
    Sender: (sender) => SignalRole.Sender({ targetIndex: sender.targetIndex }),
    Guesser: (guesser) => SignalRole.Guesser({ lock: ownLock(guesser.lock) }),
    Watcher: () => SignalRole.Watcher(),
  });

const lockMark = (context: ClientContext, lock: PendingLock): LockMark => ({
  player: personOf(context, lock.playerId),
  afterClue: lock.afterClue,
});

const revealedLock = (context: ClientContext, lock: Lock): RevealedLock => ({
  ...lockMark(context, lock),
  candidateIndex: lock.candidateIndex,
  correct: lock.correct,
});

const placing = (context: ClientContext, standing: Standing) => ({
  player: personOf(context, standing.playerId),
  points: standing.points,
  rank: standing.rank,
});

export const projectSignal = (view: SignalView, context: ClientContext): SignalModel =>
  SignalViewSchema.match(view, {
    Choosing: (choosing) => SignalModel.Setup({ deck: choosing.deck, cycles: choosing.cycles }),
    Sending: (sending) =>
      SignalModel.Sending({
        round: roundInfo(context, sending.round, sending.scores),
        deadline: sending.deadline,
        role: roleOf(sending.viewer),
      }),
    Revealing: (revealing) =>
      SignalModel.Revealing({
        round: roundInfo(context, revealing.round, revealing.scores),
        clues: revealing.clues,
        shown: revealing.shown,
        nextClueAt: revealing.nextClueAt,
        locks: revealing.locks.map((lock) => lockMark(context, lock)),
        role: roleOf(revealing.viewer),
      }),
    RoundOver: (over) =>
      SignalModel.RoundOver({
        round: roundInfo(context, over.round, over.scores),
        targetIndex: over.targetIndex,
        clues: over.clues,
        locks: over.locks.map((lock) => revealedLock(context, lock)),
        awards: scoreLines(context, over.awards),
      }),
    GameOver: (over) =>
      SignalModel.Finished({
        deck: over.deck,
        standings: over.standings.map((standing) => placing(context, standing)),
      }),
  });

export const SignalClient = defineClient(Signal, projectSignal);
