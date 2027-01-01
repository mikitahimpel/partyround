import { type DemoBeat, demoPlayerIds } from "@partyround/game-sdk/screen";
import { BUZZ_WINDOW_MS, valueOf } from "../rules";
import { BoardView, type Prompt, type PublicBoard } from "../view/view-schema";

const [HOST = "", ben = "", chloe = "", dev = ""] = demoPlayerIds;
const THEMES = ["Planets", "In the kitchen", "Animals", "Words", "Sport"];
const ROWS = [0, 1, 2, 3, 4];
const FIRST_ROUND = 1;

const isPlayed = (themeIndex: number, row: number) => (themeIndex + row) % 3 === 0;

const board: PublicBoard = {
  round: FIRST_ROUND,
  themes: THEMES.map((title, themeIndex) => ({
    title,
    cells: ROWS.map((row) => ({
      value: valueOf(FIRST_ROUND, row),
      played: isPlayed(themeIndex, row),
    })),
  })),
};

const scores = [
  { playerId: ben, points: 600 },
  { playerId: chloe, points: 300 },
  { playerId: dev, points: -200 },
];

// The demo plays in English, as its themes are.
const onBoard = {
  language: "en" as const,
  board,
  scores,
  hostId: HOST,
  hosted: true,
  chooserId: ben,
};

const prompt: Prompt = {
  cell: { theme: 2, row: 3 },
  theme: "Animals",
  value: valueOf(FIRST_ROUND, 3),
  special: null,
  question: "Which bird is the fastest in a dive?",
};

export const boardDemo: ReadonlyArray<DemoBeat<BoardView>> = [
  () => BoardView.cases.Picking.make(onBoard),
  (startedAt) =>
    BoardView.cases.Buzzing.make({
      ...onBoard,
      prompt,
      closesAt: startedAt + BUZZ_WINDOW_MS,
      lockouts: [],
      attempts: [],
    }),
  () =>
    BoardView.cases.Answering.make({
      ...onBoard,
      prompt,
      responderId: chloe,
      stake: prompt.value,
      solo: false,
      attempts: [],
    }),
  () =>
    BoardView.cases.Revealed.make({
      ...onBoard,
      chooserId: chloe,
      prompt,
      answer: "The peregrine falcon",
      attempts: [{ playerId: chloe, points: prompt.value }],
    }),
];
