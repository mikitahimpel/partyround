import { Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { builtInPack, builtInPacks, isBuiltInPackId } from "./built-in-packs";
import { PackBody } from "./content";

const LOCALES = ["en", "ru"] as const;
const GAMES_WITH_PACKS = ["quiz", "board", "who-am-i"] as const;

describe("built-in packs", () => {
  it("ship one pack per language for every game", () => {
    for (const gameId of GAMES_WITH_PACKS) {
      const languages = builtInPacks
        .filter((pack) => pack.gameId === gameId)
        .map((pack) => pack.language);
      expect([...languages].sort()).toEqual([...LOCALES]);
    }
  });

  it("each pass its own game's pack check", () => {
    for (const pack of builtInPacks) {
      const decoded = Schema.decodeUnknownResult(PackBody)(pack);
      expect(Result.isSuccess(decoded), pack.id).toBe(true);
    }
  });

  it("have distinct ids that read as built-in", () => {
    const ids = builtInPacks.map((pack) => pack.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every(isBuiltInPackId)).toBe(true);
    expect(builtInPack(ids[0]!)?.id).toBe(ids[0]);
    expect(isBuiltInPackId("3f1c9a1e-0b5a-4b8e-9a2f-1a2b3c4d5e6f")).toBe(false);
  });
});
