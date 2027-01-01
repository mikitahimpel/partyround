import type { Seat } from "@partyround/game-sdk";
import { describe, expect, it } from "vitest";
import { Board } from "../definition";
import type { BoardState } from "../schema/state";
import {
  act,
  applyOk,
  CONTESTANTS,
  HOST,
  PLAIN_ANSWER,
  PLAYERS,
  picking,
  revealed,
} from "../fixtures.test-support";
import { boardReviewOf } from "./review";

const seatOf = (playerId: string): Seat => ({
  playerId,
  name: playerId.toUpperCase(),
  role: playerId === HOST ? "host" : "guest",
  presence: "online",
  readiness: "ready",
});

const reviewFor = (state: BoardState, viewer: string) =>
  boardReviewOf(Board.projectPlayer(state, viewer), { viewer, seats: PLAYERS.map(seatOf) });

describe("looking back at the board's shown cells", () => {
  it("has nothing before a cell is shown", () => {
    expect(reviewFor(picking(), CONTESTANTS[0])).toEqual([]);
  });

  it("keeps the shown cell with its answer and who got it, back on the board", () => {
    const back = applyOk(revealed(), HOST, act.continue);
    const [entry] = reviewFor(back, CONTESTANTS[0]);
    expect(entry).toMatchObject({ round: 1, number: 1, value: 100, answer: PLAIN_ANSWER });
    expect(entry?.mine).toEqual({
      player: { id: CONTESTANTS[0], name: "ANA", isYou: true },
      points: 100,
    });
    expect(reviewFor(back, CONTESTANTS[1])[0]?.mine).toBeUndefined();
  });
});
