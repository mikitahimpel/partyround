import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import { boardActions, type BoardModel } from "@partyround/game-board";
import { boardFixtures } from "$lib/modules/dev-preview";
import BoardGame from "./board-game.svelte";

const { boardBidding, boardBuzzing, boardJudging, boardPicking, boardRevealed, boardSetup } =
  boardFixtures;

const renderGame = (model: BoardModel, playerCount = 4) => {
  const onAction = vi.fn();
  render(BoardGame, { props: { model, playerCount, isSending: false, onAction } });
  return onAction;
};

const button = (name: string | RegExp) => screen.getByRole("button", { name });

// How long the host holds a counting-down button to skip the wait (HoldButton).
const LONG_PRESS_MS = 600;

describe("BoardGame", () => {
  test("lets the host open the board once two players are in", async () => {
    const onAction = renderGame(boardSetup);
    await fireEvent.click(button("Open the board"));
    expect(onAction).toHaveBeenCalledWith(boardActions.begin());
  });

  test("keeps the board shut without two players besides the host", () => {
    renderGame(boardSetup, 2);
    expect(button("Open the board")).toHaveProperty("disabled", true);
  });

  test("lets the player in control pick a cell by its theme and value", async () => {
    const onAction = renderGame(boardPicking);
    await fireEvent.click(button("Planets for 300"));
    expect(onAction).toHaveBeenCalledWith(boardActions.pick({ theme: 0, row: 2 }));
  });

  test("makes the phone a buzzer once the buzzers open", async () => {
    const onAction = renderGame(boardBuzzing);
    expect(screen.queryByText("Answer")).toBeNull();
    await fireEvent.click(button("I know!"));
    expect(onAction).toHaveBeenCalledWith(boardActions.buzz());
  });

  test("shows the host the answer and lets them judge", async () => {
    const onAction = renderGame(boardJudging);
    expect(screen.getByText("Answer")).toBeTruthy();
    await fireEvent.click(button("Wrong"));
    expect(onAction).toHaveBeenCalledWith(boardActions.judge(false));
  });

  test("holds Back to the board while the answer is up; a long press goes at once", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const onAction = renderGame(boardRevealed);
    const back = button("Back to the board");
    await fireEvent.click(back);
    expect(onAction).not.toHaveBeenCalled();
    await fireEvent.pointerDown(back);
    vi.advanceTimersByTime(LONG_PRESS_MS);
    expect(onAction).toHaveBeenCalledWith(boardActions.continueEarly());
    vi.useRealTimers();
  });

  test("sends a bid only when it is within the bounds", async () => {
    const onAction = renderGame(boardBidding);
    const input = screen.getByRole("textbox");
    await fireEvent.input(input, { target: { value: "100" } });
    expect(button("Bid")).toHaveProperty("disabled", true);
    await fireEvent.input(input, { target: { value: "500" } });
    await fireEvent.click(button("Bid"));
    expect(onAction).toHaveBeenCalledWith(boardActions.bid(500));
  });
});
