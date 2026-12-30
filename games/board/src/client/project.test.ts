import type { ClientContext, Seat } from "@partyround/game-sdk";
import { describe, expect, it } from "vitest";
import { Board } from "../definition";
import type { BoardState } from "../schema/state";
import {
  act,
  answering,
  applyOk,
  bidding,
  buzzing,
  finalJudging,
  finalWagers,
  gameOver,
  gifting,
  HOST,
  PLAIN_ANSWER,
  PLAYERS,
  picking,
  reading,
  revealed,
  setup,
} from "../fixtures.test-support";
import { amountWithin } from "./actions";
import { projectBoard } from "./project";
import type { BoardModel } from "./model";

const seatOf = (playerId: string): Seat => ({
  playerId,
  name: playerId.toUpperCase(),
  role: playerId === HOST ? "host" : "guest",
  presence: "online",
  readiness: "ready",
});

const contextFor = (viewer: string): ClientContext => ({ viewer, seats: PLAYERS.map(seatOf) });

const modelFor = (state: BoardState, viewer: string) =>
  projectBoard(Board.projectPlayer(state, viewer), contextFor(viewer));

const expectTag = <Tag extends BoardModel["_tag"]>(model: BoardModel, tag: Tag) => {
  if (model._tag !== tag) throw new Error(`expected ${tag}, got ${model._tag}`);
  return model as Extract<BoardModel, { readonly _tag: Tag }>;
};

describe("BoardClient projection", () => {
  it("tells the host from the players before the game", () => {
    expect(expectTag(modelFor(setup(), HOST), "Setup").isHost).toBe(true);
    expect(expectTag(modelFor(setup(), "ana"), "Setup").isHost).toBe(false);
  });

  it("lets the player in control and the host pick", () => {
    const state = picking();
    const chooser = state.table.chooserId;
    const other = state.table.order.find((id) => id !== chooser) ?? "";
    expect(expectTag(modelFor(state, chooser), "Picking")).toMatchObject({
      canPick: true,
      canEndRound: false,
      role: "contestant",
    });
    expect(expectTag(modelFor(state, other), "Picking").canPick).toBe(false);
    expect(expectTag(modelFor(state, HOST), "Picking")).toMatchObject({
      canPick: true,
      canEndRound: true,
      role: "host",
    });
  });

  it("lays out the board as themes over values", () => {
    const grid = expectTag(modelFor(picking(), "ana"), "Picking").grid;
    expect(grid.themes).toHaveLength(5);
    expect(grid.themes[0]?.cells.map((cell) => cell.value)).toEqual([100, 200, 300, 400, 500]);
  });

  it("shows an early buzzer while reading and a ready one after", () => {
    const early = expectTag(modelFor(reading(), "ana"), "Question");
    expect(early.buzzer._tag).toBe("Early");
    expect(early.stage._tag).toBe("Reading");
    const open = expectTag(modelFor(buzzing(), "ana"), "Question");
    expect(open.buzzer._tag).toBe("Ready");
    expect(expectTag(modelFor(buzzing(), HOST), "Question").buzzer._tag).toBe("Off");
  });

  it("gives the host the answer and the judging buttons", () => {
    const host = expectTag(modelFor(answering("ben"), HOST), "Question");
    expect(host).toMatchObject({ answer: PLAIN_ANSWER, canJudge: true, canReveal: false });
    expect(host.stage).toMatchObject({ _tag: "Answering", responder: { id: "ben" } });
    const player = expectTag(modelFor(answering("ben"), "ben"), "Question");
    expect(player).toMatchObject({ answer: null, canJudge: false });
    expect(player.buzzer._tag).toBe("Answering");
  });

  it("marks a player who already answered as spent", () => {
    const reopened = applyOk(answering("ben"), HOST, act.judge(false));
    expect(expectTag(modelFor(reopened, "ben"), "Question").buzzer._tag).toBe("Spent");
    expect(expectTag(modelFor(reopened, "cleo"), "Question").buzzer._tag).toBe("Ready");
  });

  it("shows the answer to everyone once revealed, and lets the host move on", () => {
    expect(expectTag(modelFor(revealed(), "cleo"), "Question").answer).toBe(PLAIN_ANSWER);
    expect(expectTag(modelFor(revealed(), HOST), "Question").canContinue).toBe(true);
  });

  it("offers the other players as gift recipients", () => {
    const state = gifting();
    const model = expectTag(modelFor(state, state.table.chooserId), "Gifting");
    expect(model.canGift).toBe(true);
    expect(model.recipients.map((person) => person.id)).not.toContain(state.table.chooserId);
    expect(model.recipients).toHaveLength(2);
  });

  it("bounds a bid and remembers the player's own", () => {
    const before = expectTag(modelFor(bidding(), "ana"), "Bidding");
    expect(before).toMatchObject({ canBid: true, minBid: 500, maxBid: 500, ownBid: null });
    const after = expectTag(modelFor(applyOk(bidding(), "ana", act.passBid), "ana"), "Bidding");
    expect(after).toMatchObject({ canBid: false, ownBid: { amount: null } });
  });

  it("lets only finalists wager, up to their score", () => {
    expect(expectTag(modelFor(finalWagers(), "ana"), "FinalWager")).toMatchObject({
      canWager: true,
      maxWager: 500,
      role: "contestant",
    });
    expect(expectTag(modelFor(finalWagers(), "cleo"), "FinalWager")).toMatchObject({
      canWager: false,
      role: "watcher",
    });
  });

  it("hands the host the next final answer to judge", () => {
    const model = expectTag(modelFor(finalJudging(), HOST), "FinalJudging");
    expect(model.upcoming).toMatchObject({ player: { id: "ben" }, response: "Edison" });
    expect(model.canJudge).toBe(true);
    expect(model.pending.map((person) => person.id)).toEqual(["ben", "ana"]);
  });

  it("ranks the final standings", () => {
    const model = expectTag(modelFor(gameOver(), "ana"), "Finished");
    expect(model.standings.map((placing) => [placing.player.id, placing.rank])).toEqual([
      ["ana", 1],
      ["ben", 2],
      ["cleo", 3],
    ]);
    expect(model.final?.verdicts).toHaveLength(2);
  });
});

describe("Board amounts", () => {
  it("accepts a whole amount within the bounds only", () => {
    expect(amountWithin(" 300 ", 100, 500)).toBe(300);
    expect(amountWithin("50", 100, 500)).toBeNull();
    expect(amountWithin("600", 100, 500)).toBeNull();
    expect(amountWithin("1.5", 0, 5)).toBeNull();
    expect(amountWithin("", 0, 5)).toBeNull();
  });
});
