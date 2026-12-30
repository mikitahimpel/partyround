import { builtInPacks } from "@partyround/games";
import type { GameNight } from "@partyround/protocol-library";
import type { GameModeId } from "@partyround/schema";

// A short quiz warms the room up; Who Am I then gets everyone talking.
const EXAMPLE_GAMES: ReadonlyArray<GameModeId> = ["quiz", "who-am-i"];

/** The example night's rounds: each game's built-in pack in `language`, else in English. */
export const exampleNightRounds = (language: string): GameNight["rounds"] =>
  EXAMPLE_GAMES.flatMap((gameId) => {
    const shipped = builtInPacks.filter((pack) => pack.gameId === gameId);
    const pack =
      shipped.find((candidate) => candidate.language === language) ??
      shipped.find((candidate) => candidate.language === "en");
    return pack === undefined ? [] : [{ gameId, packId: pack.id }];
  }) as GameNight["rounds"];
