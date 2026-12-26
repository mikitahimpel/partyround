import { Data } from "effect";
import { SignalRole, type RevealedLock, type SignalModel } from "@partyround/game-signal";

export type CandidateMark = Data.TaggedEnum<{
  Open: {};
  Chosen: {};
  Target: {};
  Locked: {};
  Dimmed: {};
  Correct: { readonly pickers: ReadonlyArray<string> };
  Missed: { readonly pickers: ReadonlyArray<string> };
}>;
export const CandidateMark = Data.taggedEnum<CandidateMark>();

type Sending = Extract<SignalModel, { readonly _tag: "Sending" }>;
type Revealing = Extract<SignalModel, { readonly _tag: "Revealing" }>;
type RoundOver = Extract<SignalModel, { readonly _tag: "RoundOver" }>;

const indexes = (count: number) => Array.from({ length: count }, (_, index) => index);

const targetMarks = (count: number, targetIndex: number) =>
  indexes(count).map((index) =>
    index === targetIndex ? CandidateMark.Target() : CandidateMark.Dimmed(),
  );

const openMarks = (count: number) => indexes(count).map(() => CandidateMark.Open());

const lockedMarks = (count: number, lockedIndex: number) =>
  indexes(count).map((index) =>
    index === lockedIndex ? CandidateMark.Locked() : CandidateMark.Dimmed(),
  );

export const markLive = (model: Sending | Revealing): ReadonlyArray<CandidateMark> => {
  const count = model.round.candidates.length;
  return SignalRole.$match(model.role, {
    Sender: ({ targetIndex }) => targetMarks(count, targetIndex),
    Guesser: ({ lock }) =>
      lock === null ? openMarks(count) : lockedMarks(count, lock.candidateIndex),
    Watcher: () => openMarks(count),
  });
};

const pickersOf = (locks: ReadonlyArray<RevealedLock>, index: number) =>
  locks.filter((lock) => lock.candidateIndex === index).map((lock) => lock.player.name);

const revealedMark = (model: RoundOver, index: number): CandidateMark => {
  const pickers = pickersOf(model.locks, index);
  if (index === model.targetIndex) return CandidateMark.Correct({ pickers });
  if (pickers.length > 0) return CandidateMark.Missed({ pickers });
  return CandidateMark.Dimmed();
};

export const markRevealed = (model: RoundOver): ReadonlyArray<CandidateMark> =>
  indexes(model.round.candidates.length).map((index) => revealedMark(model, index));
