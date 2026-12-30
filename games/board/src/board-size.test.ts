import { Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { BoardContent, BoardPackContent } from "./content";
import { act, applyOk, expectPhase, HOST, scoreOn, setup } from "./fixtures.test-support";
import { DEFAULT_BOARD_SIZE, MAX_ROUNDS, questionCountOf, type BoardSize } from "./rules";
import { BoardAction } from "./schema/action";
import { QuestionSet, sizeOfSet } from "./schema/question-set";
import type { BoardState } from "./schema/state";
import { builtInSet } from "./sets";

const decodeSet = Schema.decodeUnknownResult(QuestionSet);
const decodeContent = Schema.decodeUnknownSync(BoardPackContent);

/** The built-in English set cut (or its first round repeated) to this size, every cell plain. */
const setOfSize = (size: BoardSize): QuestionSet => {
  const source = builtInSet("en");
  const rounds = Array.from({ length: size.rounds }, (_value, index) => {
    const round = source.rounds[index] ?? source.rounds[0];
    return {
      themes: (round?.themes ?? []).slice(0, size.themes).map((theme) => ({
        ...theme,
        questions: theme.questions
          .slice(0, size.questions)
          .map(({ special: _special, ...question }) => question),
      })),
    };
  });
  const { final, ...rest } = source;
  return { ...rest, rounds, ...(size.final && final !== undefined ? { final } : {}) };
};

const SMALL: BoardSize = { rounds: 1, themes: 3, questions: 3, final: false };

const pickingWith = (set: QuestionSet) => {
  const configured = applyOk(setup(), HOST, BoardAction.cases.PickSet.make({ set }));
  return expectPhase(applyOk(configured, HOST, act.begin), "Picking");
};

const clearBoard = (start: BoardState, size: BoardSize) => {
  let state = start;
  for (let theme = 0; theme < size.themes; theme += 1) {
    for (let row = 0; row < size.questions; row += 1) {
      state = scoreOn(state, { theme, row }, "ana");
    }
  }
  return state;
};

describe("Board pack sizes", () => {
  it("accepts 3 themes × 3 questions in one round without a final", () => {
    const set = setOfSize(SMALL);
    expect(Result.isSuccess(decodeSet(set))).toBe(true);
    expect(sizeOfSet(set)).toEqual(SMALL);
    expect(BoardContent.summarize(decodeContent({ set }))).toEqual({ count: 9, unit: "questions" });
  });

  it("counts the default board as two rounds of 5 × 5 and a final", () => {
    expect(sizeOfSet(builtInSet("ru"))).toEqual(DEFAULT_BOARD_SIZE);
    expect(questionCountOf(DEFAULT_BOARD_SIZE)).toBe(51);
  });

  it("refuses rounds of different shapes and too many rounds", () => {
    const set = setOfSize({ ...SMALL, rounds: 2 });
    const [first, second] = set.rounds;
    const uneven = { ...set, rounds: [first, { themes: second?.themes.slice(0, 2) }] };
    expect(String(Result.getFailure(decodeSet(uneven)) ?? "")).toContain("needs 3 themes");
    const tooMany = setOfSize({ ...SMALL, rounds: MAX_ROUNDS + 1 });
    expect(Result.isFailure(decodeSet(tooMany))).toBe(true);
  });
});

describe("Playing a board of another size", () => {
  it("ends the game when the last board of a pack without a final is cleared", () => {
    const state = clearBoard(pickingWith(setOfSize(SMALL)), SMALL);
    expect(expectPhase(state, "GameOver").final).toBeNull();
  });

  it("plays a third round worth 300 a row before the final", () => {
    const size: BoardSize = { rounds: 3, themes: 2, questions: 2, final: true };
    let state: BoardState = pickingWith(setOfSize(size));
    state = applyOk(applyOk(state, HOST, act.endRound), HOST, act.endRound);
    const third = expectPhase(state, "Picking");
    expect(third.table.round).toBe(3);
    const cleared = clearBoard(third, size);
    expect(cleared._tag).toBe("FinalWagers");
  });
});
