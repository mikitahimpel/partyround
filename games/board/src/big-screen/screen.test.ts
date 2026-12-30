import { describe, expect, it } from "vitest";
import { demoSeats, type Scene, type StageScreen } from "@partyround/game-sdk/screen";
import { Board } from "../definition";
import type { BoardState } from "../schema/state";
import {
  answering,
  applyOk,
  act,
  bidding,
  buzzing,
  context,
  finalJudging,
  gameOver,
  gifting,
  HOST,
  PLAIN,
  PLAIN_ANSWER,
  picking,
  reading,
  revealed,
  setup,
} from "../fixtures.test-support";
import { boardBigScreen } from "./index";

const scene = (locale: Scene["locale"] = "en"): Scene => ({
  seats: demoSeats,
  timerEndsAt: null,
  locale,
});

const screenOf = (state: BoardState, locale: Scene["locale"] = "en") =>
  boardBigScreen.screen(Board.projectDisplay(state), scene(locale));

const playOf = (screen: StageScreen) => {
  if (screen._tag !== "Play") throw new Error(`expected Play, got ${screen._tag}`);
  return screen;
};

const gridOf = (screen: StageScreen) => {
  const grid = playOf(screen).body.find((block) => block._tag === "Grid");
  if (grid?._tag !== "Grid") throw new Error("expected a grid");
  return grid;
};

describe("Board big screen", () => {
  it("opens on the set's title", () => {
    expect(screenOf(setup())).toMatchObject({ _tag: "Moment", title: "Something for everyone" });
  });

  it("shows the board with spent cells empty while a player picks", () => {
    const back = applyOk(revealed(), HOST, act.continue);
    const grid = gridOf(screenOf(back));
    expect(grid.columns).toHaveLength(5);
    expect(grid.columns[PLAIN.theme]?.cells[PLAIN.row]?.state).toBe("played");
    expect(grid.columns[0]?.cells.map((cell) => cell.label)).toEqual([
      "100",
      "200",
      "300",
      "400",
      "500",
    ]);
    expect(gridOf(screenOf(picking())).columns[0]?.title).toBe("Planets");
  });

  it("lights the picked cell for a gift, and names the cell up for bids", () => {
    expect(gridOf(screenOf(gifting())).columns[2]?.cells[2]?.state).toBe("picked");
    expect(playOf(screenOf(bidding())).body).toEqual([
      { _tag: "Placard", text: "Planets · worth 500" },
    ]);
  });

  it("puts the question in the heading and never the answer before the reveal", () => {
    for (const state of [reading(), buzzing(), answering()]) {
      const screen = screenOf(state);
      expect(playOf(screen).heading.title).toBe("Which appliance keeps food cold?");
      expect(JSON.stringify(screen)).not.toContain(PLAIN_ANSWER);
    }
  });

  it("shows the answer once it is revealed", () => {
    expect(playOf(screenOf(revealed())).body).toEqual([{ _tag: "Placard", text: PLAIN_ANSWER }]);
  });

  it("speaks Russian on a Russian screen", () => {
    expect(boardBigScreen.eyebrow(Board.projectDisplay(picking()), "ru")).toBe("Раунд 1");
    expect(boardBigScreen.title.ru).toBe("Табло");
  });

  it("names the cell in play in the eyebrow, with its special", () => {
    expect(boardBigScreen.eyebrow(Board.projectDisplay(gifting()), "en")).toBe(
      "Round 1 · Animals · 300 · Gift",
    );
  });

  it("keeps final answers face down until each is judged", () => {
    const screen = playOf(screenOf(finalJudging()));
    const people = screen.body.find((block) => block._tag === "People");
    expect(
      people?._tag === "People" && people.entries.every((entry) => entry.text === undefined),
    ).toBe(true);
  });

  it("ends on the final and the podium", () => {
    const screen = screenOf(gameOver());
    expect(screen).toMatchObject({ _tag: "Results", title: "Final scores" });
  });

  it("keeps the scores beside the board while a player picks, the chooser marked", () => {
    const standings = gridOf(screenOf(picking())).standings;
    expect(standings?._tag).toBe("Scores");
    const marks = standings?._tag === "Scores" ? standings.entries.map((entry) => entry.mark) : [];
    expect(marks.filter((mark) => mark === "turn")).toHaveLength(1);
  });

  it("heads the results with the final question and numbers only the answers", () => {
    const state = gameOver();
    const screen = screenOf(state);
    if (screen._tag !== "Results") throw new Error(`expected Results, got ${screen._tag}`);
    const final = state.final;
    expect(screen.lead).toEqual({ text: final?.question, note: final?.answer });
    expect(screen.rows.map((row) => row.number)).toEqual([1, 2]);
    expect(screen.rows.some((row) => row.text === final?.question)).toBe(false);
  });

  it("tones each finalist's note by whether they were right", () => {
    const state = gameOver();
    const screen = screenOf(state);
    if (screen._tag !== "Results") throw new Error(`expected Results, got ${screen._tag}`);
    const verdicts = state.final?.verdicts ?? [];
    const tones = verdicts.map((verdict) => (verdict.correct ? "right" : "wrong"));
    expect(screen.rows.map((row) => row.tone)).toEqual(tones);
  });

  it("speaks the language its set is written in", () => {
    const english = Board.initial({ locale: "en" }, context());
    const russian = Board.initial({ locale: "ru" }, context());
    expect(boardBigScreen.language?.(Board.projectDisplay(english))).toBe("en");
    expect(boardBigScreen.language?.(Board.projectDisplay(russian))).toBe("ru");
    expect(boardBigScreen.language?.(Board.projectDisplay(picking()))).toBe("en");
    expect(boardBigScreen.language?.(Board.projectDisplay(finalJudging()))).toBe("en");
    expect(boardBigScreen.language?.(Board.projectDisplay(gameOver()))).toBe("en");
  });

  it("ranks contestants on the side board and marks who holds the turn", () => {
    const view = Board.projectDisplay(answering("ben"));
    const standings = boardBigScreen.standings(view, demoSeats);
    expect(standings._tag).toBe("Scores");
    const marks = standings._tag === "Scores" ? standings.entries.map((entry) => entry.mark) : [];
    expect(marks.filter((mark) => mark === "turn")).toHaveLength(1);
  });
});
