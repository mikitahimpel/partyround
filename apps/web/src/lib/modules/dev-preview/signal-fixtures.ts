import { SignalModel, SignalRole, type Person, type RoundInfo } from "@partyround/game-signal";

const person = (name: string, isYou = false): Person => ({ id: name, name, isYou });

const ALICE = person("alice", true);
const BOB = person("bob");
const CARA = person("cara");
const DAN = person("dan");

const DECK = { id: "en-home", title: "At home", locale: "en" } as const;
// Timers sit far enough ahead that a screenshot never catches them at zero.
const SENDING_WINDOW_MS = 45_000;
const NEXT_CLUE_MS = 8_000;

const CANDIDATES = ["Kettle", "Pillow", "Ladder", "Candle", "Mirror", "Blanket"];
const GRID = [
  "Steam",
  "Soft",
  "Climb",
  "Wax",
  "Glass",
  "Warm",
  "Night",
  "Boil",
  "Feather",
  "Rung",
  "Flame",
  "Reflect",
  "Wool",
  "Tea",
  "Sleep",
  "High",
];

const round = (sender: Person): RoundInfo => ({
  number: 2,
  totalRounds: 4,
  sender,
  candidates: CANDIDATES,
  grid: GRID,
  scores: [
    { player: ALICE, points: 3 },
    { player: BOB, points: 5 },
    { player: CARA, points: 2 },
    { player: DAN, points: 0 },
  ],
});

export const signalSetup = SignalModel.Setup({ deck: DECK, cycles: 1 });

export const signalSender = SignalModel.Sending({
  round: round(ALICE),
  deadline: Date.now() + SENDING_WINDOW_MS,
  role: SignalRole.Sender({ targetIndex: 0 }),
});

export const signalWaitingForClues = SignalModel.Sending({
  round: round(BOB),
  deadline: Date.now() + SENDING_WINDOW_MS,
  role: SignalRole.Guesser({ lock: null }),
});

export const signalGuessing = SignalModel.Revealing({
  round: round(BOB),
  clues: ["Steam", "Boil"],
  shown: 2,
  nextClueAt: Date.now() + NEXT_CLUE_MS,
  locks: [{ player: CARA, afterClue: 1 }],
  role: SignalRole.Guesser({ lock: null }),
});

export const signalRoundOver = SignalModel.RoundOver({
  round: round(BOB),
  targetIndex: 0,
  clues: ["Steam", "Boil", "Tea"],
  locks: [
    { player: CARA, afterClue: 1, candidateIndex: 0, correct: true },
    { player: ALICE, afterClue: 2, candidateIndex: 3, correct: false },
  ],
  awards: [
    { player: BOB, points: 3 },
    { player: CARA, points: 3 },
  ],
});

export const signalFinished = SignalModel.Finished({
  deck: DECK,
  standings: [
    { player: BOB, points: 9, rank: 1 },
    { player: ALICE, points: 7, rank: 2 },
    { player: CARA, points: 7, rank: 2 },
    { player: DAN, points: 2, rank: 4 },
  ],
});
