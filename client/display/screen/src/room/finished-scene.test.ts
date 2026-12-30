import { describe, expect, it } from "@effect/vitest";
import { demoSeats, demoPlayerIds } from "@partyround/display-model";

import { boardBigScreen, BoardView, builtInSet, summarizeSet } from "@partyround/game-board";
import { whoAmIBigScreen } from "@partyround/game-who-am-i";
import { gameStageOf, type GameStage, RoomStage } from "../tv-screen.ts";
import { finishedSceneOf } from "./finished-scene.ts";

const finished = (game: GameStage) =>
  RoomStage.Finished({ seats: demoSeats, game }) as Extract<RoomStage, { _tag: "Finished" }>;

describe("finishedSceneOf", () => {
  it("ends a game with points on the podium", () => {
    const standings = demoPlayerIds.map((playerId, rank) => ({
      playerId,
      points: 100 * (demoPlayerIds.length - rank),
      rank: rank + 1,
    }));
    const over = BoardView.cases.GameOver.make({
      set: summarizeSet(builtInSet("en")),
      hostId: "host",
      standings,
      final: null,
    });
    const game = gameStageOf("board", boardBigScreen, over);
    expect(finishedSceneOf(finished(game))._tag).toBe("Podium");
  });

  it("ends Who Am I on its last view", () => {
    const game = gameStageOf("who-am-i", whoAmIBigScreen, {
      _tag: "RoundOver",
      round: 1,
      roles: [],
    });
    expect(finishedSceneOf(finished(game))._tag).toBe("LastView");
  });
});
