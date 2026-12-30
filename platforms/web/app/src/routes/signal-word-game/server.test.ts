import { isRedirect } from "@sveltejs/kit";
import { describe, expect, it } from "vitest";
import { GET } from "./+server";

const locationFor = (path: string) => {
  try {
    GET({ url: new URL(`https://partyround.day${path}`) } as Parameters<typeof GET>[0]);
  } catch (thrown) {
    if (isRedirect(thrown)) return [thrown.status, thrown.location];
  }
  return undefined;
};

describe("the retired Signal page", () => {
  it("moves permanently to Board's page", () => {
    expect(locationFor("/signal-word-game")).toEqual([301, "/category-quiz-game"]);
  });

  it("keeps the Russian prefix", () => {
    expect(locationFor("/ru/signal-word-game")).toEqual([301, "/ru/category-quiz-game"]);
  });
});
