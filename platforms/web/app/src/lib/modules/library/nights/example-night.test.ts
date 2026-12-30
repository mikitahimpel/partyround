import { describe, expect, it } from "vitest";
import { exampleNightRounds } from "./example-night";

describe("exampleNightRounds", () => {
  it("plays the built-in quiz, then Who Am I, in the host's language", () => {
    expect(exampleNightRounds("ru")).toEqual([
      { gameId: "quiz", packId: "built-in-quiz-ru" },
      { gameId: "who-am-i", packId: "built-in-who-am-i-ru" },
    ]);
  });

  it("falls back to English packs", () => {
    expect(exampleNightRounds("de").map((round) => round.packId)).toEqual([
      "built-in-quiz-en",
      "built-in-who-am-i-en",
    ]);
  });
});
