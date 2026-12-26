import { SignalModel, SignalRole, type Person, type RoundInfo } from "@partyround/game-signal";

const person = (name: string, isYou = false): Person => ({ id: name.toLowerCase(), name, isYou });

export const ANA = person("Ana");
export const BEN = person("Ben", true);
export const CLEO = person("Cleo");

export const CANDIDATES = ["Kettle", "Pillow", "Ladder", "Candle", "Mirror", "Blanket"];
export const GRID = [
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

export const round = (overrides: Partial<RoundInfo> = {}): RoundInfo => ({
  number: 1,
  totalRounds: 3,
  sender: ANA,
  candidates: CANDIDATES,
  grid: GRID,
  scores: [
    { player: ANA, points: 0 },
    { player: BEN, points: 0 },
    { player: CLEO, points: 0 },
  ],
  ...overrides,
});

const FAR_FUTURE = Date.now() + 60_000;

export const senderSending = () =>
  SignalModel.Sending({
    round: round({ sender: { ...BEN } }),
    deadline: FAR_FUTURE,
    role: SignalRole.Sender({ targetIndex: 0 }),
  });

export const guesserRevealing = () =>
  SignalModel.Revealing({
    round: round(),
    clues: ["Steam"],
    shown: 1,
    nextClueAt: FAR_FUTURE,
    locks: [{ player: CLEO, afterClue: 1 }],
    role: SignalRole.Guesser({ lock: null }),
  });

export const roundOver = (number: number) =>
  SignalModel.RoundOver({
    round: round({ number }),
    targetIndex: 0,
    clues: ["Steam", "Boil", "Tea"],
    locks: [
      { player: CLEO, afterClue: 1, candidateIndex: 0, correct: true },
      { player: BEN, afterClue: 2, candidateIndex: 3, correct: false },
    ],
    awards: [
      { player: ANA, points: 3 },
      { player: CLEO, points: 3 },
    ],
  });

export const tiedFinish = () =>
  SignalModel.Finished({
    deck: { id: "en-home", title: "At home", locale: "en" },
    standings: [
      { player: ANA, points: 7, rank: 1 },
      { player: CLEO, points: 7, rank: 1 },
      { player: BEN, points: 2, rank: 3 },
    ],
  });

export const setup = () =>
  SignalModel.Setup({ deck: { id: "en-home", title: "At home", locale: "en" }, cycles: 1 });
