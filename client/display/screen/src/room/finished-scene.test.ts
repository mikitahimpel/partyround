import { describe, expect, it } from "@effect/vitest";
import { demoSeats, demoPlayerIds } from "@partyround/display-model";

import { boardBigScreen, BoardView, builtInSet, summarizeSet } from "@partyround/game-board";
import { whoAmIBigScreen } from "@partyround/game-who-am-i";
import { gameStageOf, type GameStage, reviewStageOf, RoomStage } from "../tv-screen.ts";
import { gameEyebrowOf } from "../games.ts";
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

  it("shows the question the host is on while they step through the review", () => {
    const over = BoardView.cases.GameOver.make({
      set: summarizeSet(builtInSet("en")),
      hostId: "host",
      standings: [],
      final: null,
      review: [
        {
          round: 1,
          theme: "Kitchen",
          value: 100,
          question: "Cold box?",
          answer: "A fridge",
          attempts: [],
        },
      ],
    });
    const game = reviewStageOf(gameStageOf("board", boardBigScreen, over), 0);
    const reviewing = RoomStage.Finished({ seats: demoSeats, game, reviewing: true });
    const scene = finishedSceneOf(reviewing as Extract<RoomStage, { _tag: "Finished" }>);
    expect(scene._tag).toBe("LastView");
    expect(game.moment).toBe("Review:0");
    expect(gameEyebrowOf(game, "en")).toBe("Going through the answers · 1 of 1");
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
