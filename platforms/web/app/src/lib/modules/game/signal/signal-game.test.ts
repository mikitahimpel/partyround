import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import type { SignalModel } from "@partyround/game-signal";
import SignalGame from "./signal-game.svelte";
import {
  guesserRevealing,
  roundOver,
  senderSending,
  setup,
  tiedFinish,
} from "./signal-fixtures.test-support";

const renderGame = (
  model: SignalModel,
  overrides: { isHost?: boolean; playerCount?: number } = {},
) => {
  const onAction = vi.fn();
  render(SignalGame, {
    props: {
      model,
      roomCode: "ABC123",
      isHost: overrides.isHost ?? false,
      playerCount: overrides.playerCount ?? 3,
      isSending: false,
      onAction,
    },
  });
  return onAction;
};

const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("SignalGame", () => {
  test("lets the Sender send exactly three clues in the order picked", async () => {
    const onAction = renderGame(senderSending());
    expect(screen.getByText("Signal “Kettle”")).toBeTruthy();
    const send = button("Send clues");
    expect(send).toHaveProperty("disabled", true);

    for (const word of ["Tea", "Steam", "Boil"]) await fireEvent.click(button(word));

    expect(button("Glass")).toHaveProperty("disabled", true);
    await fireEvent.click(send);
    expect(onAction).toHaveBeenCalledWith({ _tag: "SendClues", picks: [13, 0, 7] });
  });

  test("asks a guesser to choose a word before locking it at the current value", async () => {
    const onAction = renderGame(guesserRevealing());
    expect(button("Pick a word")).toHaveProperty("disabled", true);

    await fireEvent.click(button(/Ladder/));
    await fireEvent.click(button("Lock “Ladder” · +3"));

    expect(onAction).toHaveBeenCalledWith({ _tag: "Lock", candidateIndex: 2 });
    expect(screen.getByText("after clue 1")).toBeTruthy();
  });

  test("shows the target and who locked what once the round is over", () => {
    renderGame(roundOver(1));
    expect(screen.getByText("The word was “Kettle”")).toBeTruthy();
    expect(screen.getByText("1 player found it.")).toBeTruthy();
    expect(screen.getByText("Waiting for the host to continue")).toBeTruthy();
  });

  test("gives the host the next round, and the results after the last one", async () => {
    const onAction = renderGame(roundOver(3), { isHost: true });
    await fireEvent.click(button("See final results"));
    expect(onAction).toHaveBeenCalledWith({ _tag: "NextRound" });
  });

  test("names every winner when players tie for first place", () => {
    renderGame(tiedFinish(), { isHost: true });
    expect(screen.getByText("Ana & Cleo share the win")).toBeTruthy();
    expect(button("Play again")).toBeTruthy();
  });

  test("keeps the host from starting with fewer than three players", () => {
    renderGame(setup(), { isHost: true, playerCount: 2 });
    expect(button("Start Signal")).toHaveProperty("disabled", true);
    expect(screen.getByText("Signal needs at least 3 players")).toBeTruthy();
  });

  test("shows a guest the chosen deck while the host sets up", () => {
    renderGame(setup());
    expect(screen.getByText("At home · English")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start Signal" })).toBeNull();
  });
});
