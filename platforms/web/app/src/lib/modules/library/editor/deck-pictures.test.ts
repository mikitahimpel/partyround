import { describe, expect, test } from "vitest";
import { deckPictures, distinctCandidates, pictureMap } from "./deck-pictures";

const fox = { imageId: "fox-id", alt: "A fox" };
const owl = { imageId: "owl-id" };

describe("deck pictures", () => {
  test("keeps candidates' order and lists each word once, ignoring case", () => {
    expect(distinctCandidates(["Fox", "owl", "fox ", "Owl", "bear"])).toEqual([
      "Fox",
      "owl",
      "bear",
    ]);
  });

  test("matches pictures to candidates ignoring case and uses the candidate's spelling", () => {
    const kept = pictureMap([{ word: "fox", image: fox }]);
    expect(deckPictures(["Fox", "Owl"], kept)).toEqual([{ word: "Fox", image: fox }]);
  });

  test("leaves out pictures of words that are no longer candidates", () => {
    const kept = pictureMap([
      { word: "fox", image: fox },
      { word: "owl", image: owl },
    ]);
    expect(deckPictures(["owl", "bear"], kept)).toEqual([{ word: "owl", image: owl }]);
  });

  test("brings a picture back when its word returns", () => {
    const kept = pictureMap([{ word: "fox", image: fox }]);
    expect(deckPictures(["fo"], kept)).toEqual([]);
    expect(deckPictures(["fox"], kept)).toEqual([{ word: "fox", image: fox }]);
  });
});
