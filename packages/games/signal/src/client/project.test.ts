import type { ClientContext, Seat } from "@partyround/game-core";
import { describe, expect, it } from "vitest";
import { Signal } from "../definition";
import {
  applyOk,
  choosing,
  gameOver,
  guessersOf,
  PLAYERS,
  revealing,
  roundOver,
  sending,
} from "../fixtures.test-support";
import { projectSignal } from "./project";

const seatOf = (playerId: string): Seat => ({
  playerId,
  name: playerId.toUpperCase(),
  role: playerId === "ana" ? "host" : "guest",
  presence: "online",
  readiness: "ready",
});

const contextFor = (viewer: string): ClientContext => ({ viewer, seats: PLAYERS.map(seatOf) });

const modelFor = (state: Parameters<typeof Signal.projectPlayer>[0], viewer: string) =>
  projectSignal(Signal.projectPlayer(state, viewer), contextFor(viewer));

describe("SignalClient projection", () => {
  it("turns the choosing view into the setup model", () => {
    const model = modelFor(choosing(), "ana");
    expect(model).toMatchObject({ _tag: "Setup", cycles: 1, deck: { locale: "en" } });
  });

  it("gives the Sender a Sender role with the target and names the sender for everyone", () => {
    const state = sending();
    const sender = modelFor(state, state.round.senderId);
    const [guesser = ""] = guessersOf(state);
    const other = modelFor(state, guesser);
    if (sender._tag !== "Sending" || other._tag !== "Sending") throw new Error("expected Sending");
    expect(sender.role).toMatchObject({ _tag: "Sender", targetIndex: state.round.targetIndex });
    expect(other.role).toMatchObject({ _tag: "Guesser", lock: null });
    expect(other.round.sender).toEqual({
      id: state.round.senderId,
      name: state.round.senderId.toUpperCase(),
      isYou: false,
    });
  });

  it("names every lock during the reveal without its candidate", () => {
    const state = revealing();
    const [guesser = ""] = guessersOf(state);
    const locked = applyOk(state, guesser, { _tag: "Lock", candidateIndex: 2 });
    const model = modelFor(locked, guesser);
    if (model._tag !== "Revealing") throw new Error("expected Revealing");
    expect(model.locks).toEqual([
      { player: { id: guesser, name: guesser.toUpperCase(), isYou: true }, afterClue: 1 },
    ]);
    expect(model.role).toMatchObject({ _tag: "Guesser", lock: { candidateIndex: 2 } });
  });

  it("sorts awards and scores from the most points down once the round is over", () => {
    const model = modelFor(roundOver(), "ben");
    if (model._tag !== "RoundOver") throw new Error("expected RoundOver");
    const points = model.awards.map((award) => award.points);
    expect(points).toEqual([...points].sort((left, right) => right - left));
    expect(model.locks.some((entry) => entry.correct)).toBe(true);
  });

  it("keeps the ranks of the final standings", () => {
    const model = modelFor(gameOver(), "cleo");
    if (model._tag !== "Finished") throw new Error("expected Finished");
    expect(model.standings.map((placing) => placing.rank)[0]).toBe(1);
    expect(model.standings.find((placing) => placing.player.isYou)?.player.id).toBe("cleo");
  });
});
