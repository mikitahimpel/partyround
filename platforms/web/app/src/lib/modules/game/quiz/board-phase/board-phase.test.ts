import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import type { BoardModel } from "@partyround/game-quiz";
import BoardPhase from "./board-phase.svelte";

const board = (overrides: Partial<BoardModel> = {}): BoardModel => ({
  stage: 1,
  columns: [
    {
      category: "Film",
      cells: [
        { questionId: "film-100", points: 100, played: true },
        { questionId: "film-200", points: 200, played: false },
      ],
    },
    { category: undefined, cells: [{ questionId: "misc-100", points: 100, played: false }] },
  ],
  chooserName: "Owls",
  isMyTurn: true,
  canPick: true,
  ...overrides,
});

const renderBoard = (model: BoardModel, onPick = vi.fn(async () => {})) => {
  render(BoardPhase, { props: { board: model, round: 1, isHost: false, onPick } });
  return onPick;
};

describe("BoardPhase", () => {
  test("lays out a column per theme and names the questions without one", () => {
    renderBoard(board());
    expect(screen.getByRole("heading", { name: "Film" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Questions" })).toBeTruthy();
  });

  test("picks an open square on the viewer's turn", async () => {
    const onPick = renderBoard(board());
    await fireEvent.click(screen.getByRole("button", { name: "Film, 200" }));
    expect(onPick).toHaveBeenCalledWith("film-200");
  });

  test("keeps a played square dark and out of reach", () => {
    renderBoard(board());
    const played = screen.getByRole("button", { name: "Film, 100, played" });
    expect((played as HTMLButtonElement).disabled).toBe(true);
  });

  test("says who picks and locks the board on another team's turn", async () => {
    const onPick = renderBoard(board({ isMyTurn: false, canPick: false }));
    expect(screen.getByRole("heading", { name: "Owls picks" })).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "Film, 200" }));
    expect(onPick).not.toHaveBeenCalled();
  });
});
