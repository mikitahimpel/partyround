import { Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { BoardContent, BoardPackContent, BoardPackInput } from "./content";
import { MAX_SPECIALS_PER_ROUND } from "./rules";
import { QuestionSet, type QuestionSet as QuestionSetType } from "./schema/question-set";
import { BUILT_IN_SETS, builtInSet } from "./sets";

const decodeSet = Schema.decodeUnknownResult(QuestionSet);
const allSets = Object.values(BUILT_IN_SETS).flat();

const withQuestion = (
  set: QuestionSetType,
  change: (question: QuestionSetType["rounds"][0]["themes"][0]["questions"][0]) => object,
): unknown => ({
  ...set,
  rounds: set.rounds.map((round) => ({
    themes: round.themes.map((theme) => ({
      ...theme,
      questions: theme.questions.map((question) => ({ ...question, ...change(question) })),
    })),
  })),
});

describe("Board question sets", () => {
  it.each(allSets.map((set) => [set.id, set] as const))("built-in set %s decodes", (_, set) => {
    expect(Result.isSuccess(decodeSet(set))).toBe(true);
  });

  it("has a set in every language, in that language", () => {
    expect(builtInSet("en").locale).toBe("en");
    expect(builtInSet("ru").locale).toBe("ru");
  });

  it("puts a gift and a bid in every round of the built-in sets", () => {
    for (const set of allSets) {
      for (const round of set.rounds) {
        const specials = round.themes.flatMap((theme) =>
          theme.questions.flatMap((question) => (question.special ? [question.special] : [])),
        );
        expect([...specials].sort()).toEqual(["bid", "gift"]);
      }
    }
  });

  it("refuses more than a few specials in a round", () => {
    const crowded = withQuestion(builtInSet("en"), () => ({ special: "gift" }));
    const result = decodeSet(crowded);
    expect(Result.isFailure(result)).toBe(true);
    expect(String(Result.isFailure(result) ? result.failure : "")).toContain(
      `at most ${MAX_SPECIALS_PER_ROUND} special questions`,
    );
  });

  it("refuses a theme short of a question and a repeated theme", () => {
    const set = builtInSet("en");
    const [first, ...rest] = set.rounds[0].themes;
    const short = {
      ...set,
      rounds: [
        { themes: [{ ...first, questions: first?.questions.slice(1) }, ...rest] },
        set.rounds[1],
      ],
    };
    expect(Result.isFailure(decodeSet(short))).toBe(true);
    const repeated = {
      ...set,
      rounds: [{ themes: [first, first, ...rest.slice(1)] }, set.rounds[1]],
    };
    expect(String(Result.getFailure(decodeSet(repeated)) ?? "")).toContain("its own title");
  });

  it("refuses an empty answer", () => {
    expect(
      Result.isFailure(decodeSet(withQuestion(builtInSet("ru"), () => ({ answer: " " })))),
    ).toBe(true);
  });
});

describe("Board packs", () => {
  it("set the room up by picking the pack's set", () => {
    const content = BoardPackContent.make({ set: builtInSet("en") });
    expect(BoardContent.toConfigure(content, {})).toEqual([{ _tag: "PickSet", set: content.set }]);
    expect(BoardContent.summarize(content)).toEqual({ count: 51, unit: "questions" });
  });

  it("accept a picture still to be drawn while authoring", () => {
    const set = builtInSet("en");
    const input = {
      set: { ...set, final: { ...set.final, image: { generate: "A telephone", alt: "Phone" } } },
    };
    expect(Result.isSuccess(Schema.decodeUnknownResult(BoardPackInput)(input))).toBe(true);
    expect(Result.isFailure(Schema.decodeUnknownResult(BoardPackContent)(input))).toBe(true);
  });
});
