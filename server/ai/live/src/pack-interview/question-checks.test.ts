import { describe, expect, it } from "vitest";
import { describeProblems, questionProblems } from "./question-checks";

const choice = (question: string, answers: Array<string>, options: Array<string>) => ({
  question,
  answers,
  options,
});

describe("questionProblems", () => {
  it("passes well-formed questions, typed and spoken answers included", () => {
    const good = [
      choice("Столицей какой страны является Оттава?", ["Канада"], ["Канада", "США", "Мексика"]),
      choice("Which planet is closest to the Sun?", ["Mercury"], ["Mercury", "Venus", "Mars"]),
      choice("Is Mars bigger than Venus, or smaller?", ["Smaller"], ["Bigger", "Smaller"]),
      choice("Назовите самую длинную реку Европы.", ["Волга"], []),
      choice("Какой овощ делает борщ красным?", ["Свёкла"], []),
    ];
    expect(good.map(questionProblems)).toEqual(good.map(() => []));
  });

  it("catches a question turned inside out about a capital", () => {
    const broken = choice("Какая страна является столицей Оттава?", ["Канада"], ["Канада", "США"]);
    expect(questionProblems(broken)).toEqual([
      "it asks which country is a capital; ask for the country whose capital it is",
    ]);
    const english = choice("Which country is the capital Ottawa?", ["Canada"], []);
    expect(questionProblems(english)).toHaveLength(1);
  });

  it("catches a question that gives its answer away", () => {
    const giveaway = choice("Which planet is Jupiter, the largest one?", ["Jupiter"], []);
    expect(questionProblems(giveaway)).toEqual(["the question contains its own answer"]);
  });

  it("catches options that repeat and an answer that is not an option", () => {
    const repeated = choice("Which is a fruit?", ["Apple"], ["Apple", " apple ", "Stone"]);
    expect(questionProblems(repeated)).toEqual(["two options say the same thing"]);
    const missing = choice("Which is a fruit?", ["Pear"], ["Apple", "Stone"]);
    expect(questionProblems(missing)).toEqual(["the correct answer is not an option"]);
  });

  it("catches a question cut off mid-sentence", () => {
    expect(questionProblems(choice("Which river flows through", ["Nile"], []))).toEqual([
      "it is not a finished sentence",
    ]);
  });
});

describe("describeProblems", () => {
  it("names each broken question with its number and wording", () => {
    const questions = [
      choice("Which planet is closest to the Sun?", ["Mercury"], ["Mercury", "Venus"]),
      choice("Какая страна является столицей Оттава?", ["Канада"], ["Канада", "США"]),
    ];
    expect(describeProblems(questions)).toEqual([
      'Question 2 ("Какая страна является столицей Оттава?"): it asks which country is a ' +
        "capital; ask for the country whose capital it is.",
    ]);
  });
});
