import { describe, expect, it } from "vitest";
import { endRoundConfirm, unplayedCount } from "./end-round";

const board = (played: ReadonlyArray<ReadonlyArray<boolean>>) => ({
  themes: played.map((cells) => ({ cells: cells.map((isPlayed) => ({ played: isPlayed })) })),
});

describe("ending a round early", () => {
  it("counts the questions still on the board", () => {
    expect(
      unplayedCount(
        board([
          [true, false],
          [false, false],
        ]),
      ),
    ).toBe(3);
    expect(unplayedCount(board([[true], [true]]))).toBe(0);
  });

  it("asks before skipping them, naming how many", () => {
    expect(endRoundConfirm(1).message).toEqual({
      en: "1 question left on the board will be skipped.",
      ru: "Несыгранные вопросы пропадут: 1.",
    });
    expect(endRoundConfirm(19).message.en).toBe("19 questions left on the board will be skipped.");
    expect(endRoundConfirm(19).title.ru).toBe("Закончить раунд?");
  });
});
