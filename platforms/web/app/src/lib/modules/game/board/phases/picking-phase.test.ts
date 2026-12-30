import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import { BoardModel, boardActions } from "@partyround/game-board";
import PickingPhase from "./picking-phase.svelte";

const you = { id: "bob", name: "bob", isYou: true };

const picking = (canPick: boolean) =>
  BoardModel.Picking({
    grid: {
      round: 1,
      themes: [
        {
          title: "Planets",
          cells: [
            { cell: { theme: 0, row: 0 }, value: 100, played: true },
            { cell: { theme: 0, row: 1 }, value: 200, played: false },
          ],
        },
      ],
    },
    scores: [{ player: you, points: 100, inControl: canPick }],
    chooser: you,
    role: "contestant",
    canPick,
    canEndRound: false,
  });

describe("Board picking phase", () => {
  test("picks the square tapped on the shared topic grid", async () => {
    const onAction = vi.fn();
    render(PickingPhase, { props: { model: picking(true), isSending: false, onAction } });
    await fireEvent.click(screen.getByRole("button", { name: "Planets for 200" }));
    expect(onAction).toHaveBeenCalledWith(boardActions.pick({ theme: 0, row: 1 }));
  });

  test("keeps played squares and another player's turn out of reach", () => {
    render(PickingPhase, { props: { model: picking(false), isSending: false, onAction: vi.fn() } });
    const played = screen.getByRole("button", { name: "Planets for 100, played" });
    const open = screen.getByRole("button", { name: "Planets for 200" });
    expect((played as HTMLButtonElement).disabled).toBe(true);
    expect((open as HTMLButtonElement).disabled).toBe(true);
  });

  test("ends the round only once the host confirms, naming the questions left", async () => {
    const onAction = vi.fn();
    const host = { ...picking(false), role: "host" as const, canEndRound: true };
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false);
    render(PickingPhase, { props: { model: host, isSending: false, onAction } });
    const end = screen.getByRole("button", { name: "End round" });
    await fireEvent.click(end);
    expect(confirm).toHaveBeenCalledWith(
      "End this round?\n1 question left on the board will be skipped.",
    );
    expect(onAction).not.toHaveBeenCalled();
    confirm.mockReturnValueOnce(true);
    await fireEvent.click(end);
    expect(onAction).toHaveBeenCalledWith(boardActions.endRound());
    confirm.mockRestore();
  });
});
