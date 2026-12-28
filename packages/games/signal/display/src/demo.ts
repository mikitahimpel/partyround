import type { SignalView } from "@partyround/game-signal";
import { CLUE_WINDOW_MS, SEND_WINDOW_MS } from "@partyround/game-signal";
import { type DisplayDemoBeat, demoPictureIds, demoPlayerIds } from "@partyround/display-model";

const DECK = { id: "demo", title: "Around the house", locale: "en" } as const;
const CANDIDATES = ["Kettle", "Pillow", "Ladder", "Mirror", "Candle", "Blanket"];
const CLUES = ["Steam", "Whistle", "Morning"];
const TARGET_INDEX = 0;
const SENDER = demoPlayerIds[0]!;
const [, ben, chloe, dev] = demoPlayerIds;

const round = {
  number: 1,
  totalRounds: demoPlayerIds.length,
  senderId: SENDER,
  candidates: CANDIDATES,
  grid: [],
};

const scores = demoPlayerIds.map((playerId) => ({ playerId, points: 0 }));

const watcher = { _tag: "Watcher" } as const;

const revealing = (shown: 1 | 2 | 3, startedAt: number): SignalView => ({
  _tag: "Revealing",
  round,
  scores,
  clues: CLUES.slice(0, shown),
  shown,
  locks: shown === 1 ? [] : [{ playerId: ben!, afterClue: 2 }],
  nextClueAt: startedAt + CLUE_WINDOW_MS,
  viewer: watcher,
});

const awards = [
  { playerId: SENDER, points: 3 },
  { playerId: ben!, points: 2 },
  { playerId: chloe!, points: 1 },
  { playerId: dev!, points: 0 },
];

const over: SignalView = {
  _tag: "RoundOver",
  round,
  scores: scores.map((score) => ({
    ...score,
    points: awards.find((award) => award.playerId === score.playerId)?.points ?? 0,
  })),
  targetIndex: TARGET_INDEX,
  targetImage: { imageId: demoPictureIds.kettle, alt: "A kettle letting off steam" },
  clues: CLUES,
  locks: [
    { playerId: ben!, candidateIndex: TARGET_INDEX, afterClue: 2, correct: true },
    { playerId: chloe!, candidateIndex: TARGET_INDEX, afterClue: 3, correct: true },
    { playerId: dev!, candidateIndex: 3, afterClue: 3, correct: false },
  ],
  awards,
};

export const signalDemo: ReadonlyArray<DisplayDemoBeat<SignalView>> = [
  () => ({ _tag: "Choosing", deck: DECK, cycles: 1 }),
  (startedAt) => ({
    _tag: "Sending",
    round,
    scores,
    deadline: startedAt + SEND_WINDOW_MS,
    viewer: watcher,
  }),
  (startedAt) => revealing(1, startedAt),
  (startedAt) => revealing(2, startedAt),
  () => over,
];
