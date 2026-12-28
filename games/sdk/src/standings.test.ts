import { describe, expect, it } from "vitest";
import { placesOf, rankByScore, splitPodium } from "./standings";

const standing = (id: string, score: number) => ({ id, score });

type Standing = ReturnType<typeof standing>;

const ranksOf = (standings: ReadonlyArray<Standing>) =>
  rankByScore(standings).map((entry) => [entry.id, entry.rank]);

describe("rankByScore", () => {
  it("ranks by score, highest first", () => {
    const standings = [standing("bob", 40), standing("cara", 60), standing("ana", 30)];
    expect(ranksOf(standings)).toEqual([
      ["cara", 1],
      ["bob", 2],
      ["ana", 3],
    ]);
  });

  it("gives tied players the same rank and skips the places they fill", () => {
    const standings = [standing("ana", 7), standing("ben", 2), standing("cleo", 7)];
    expect(ranksOf(standings)).toEqual([
      ["ana", 1],
      ["cleo", 1],
      ["ben", 3],
    ]);
  });
});

describe("placesOf", () => {
  it("groups tied players into one shared place", () => {
    const ranked = rankByScore([standing("ana", 5), standing("ben", 5), standing("cleo", 1)]);
    const places = placesOf(ranked).map((place) => ({
      rank: place.rank,
      ids: place.standings.map((entry) => entry.id),
    }));
    expect(places).toEqual([
      { rank: 1, ids: ["ana", "ben"] },
      { rank: 3, ids: ["cleo"] },
    ]);
  });
});

describe("splitPodium", () => {
  it("keeps places up to third on the podium and lists the rest", () => {
    const scores = [9, 8, 8, 6, 5, 5];
    const ranked = rankByScore(scores.map((score, index) => standing(`p${index}`, score)));
    const { podium, rest } = splitPodium(ranked);
    expect(podium.map((place) => place.rank)).toEqual([1, 2]);
    expect(rest.map((entry) => [entry.id, entry.rank])).toEqual([
      ["p3", 4],
      ["p4", 5],
      ["p5", 5],
    ]);
  });

  it("puts everyone on one place when all are tied", () => {
    const ranked = rankByScore(["a", "b", "c", "d", "e"].map((id) => standing(id, 1)));
    const { podium, rest } = splitPodium(ranked);
    expect(podium).toHaveLength(1);
    expect(podium[0]?.standings).toHaveLength(5);
    expect(rest).toEqual([]);
  });
});
