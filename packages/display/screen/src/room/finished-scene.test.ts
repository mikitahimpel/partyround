import { describe, expect, it } from "@effect/vitest";
import { demoSeats, demoPlayerIds } from "@partyround/display-model";

import { GameStage, RoomStage } from "../tv-screen.ts";
import { finishedSceneOf } from "./finished-scene.ts";

const finished = (game: GameStage) =>
  RoomStage.Finished({ seats: demoSeats, game }) as Extract<RoomStage, { _tag: "Finished" }>;

describe("finishedSceneOf", () => {
  it("ends a game with points on the podium", () => {
    const scores = demoPlayerIds.map((playerId, points) => ({ playerId, points }));
    const game = GameStage.Signal({ view: { _tag: "GameOver", standings: scores } as never });
    expect(finishedSceneOf(finished(game))._tag).toBe("Podium");
  });

  it("ends Who Am I on its last view", () => {
    const game = GameStage.WhoAmI({ view: { _tag: "RoundOver", round: 1, roles: [] } });
    expect(finishedSceneOf(finished(game))._tag).toBe("LastView");
  });
});
