import { Effect } from "effect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HostPress, type HostRemote } from "@partyround/client-display";
import { hostGameStep } from "@partyround/game-sdk";
import { browserDialogs, gridPicksOf } from "./host-press";

const PICK = hostGameStep({ _tag: "PickCell", questionId: "q1" });

const confirm = {
  title: { en: "End this game?", ru: "Завершить игру?" },
  message: { en: "Everyone goes to the results.", ru: "Все перейдут к итогам." },
  action: { en: "End game", ru: "Завершить игру" },
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the browser's dialogs for the host", () => {
  it("asks through window.confirm in the display's language and returns its answer", () => {
    const ask = vi.spyOn(window, "confirm").mockReturnValueOnce(false);
    const answer = Effect.runSync(browserDialogs("ru").confirm(confirm));
    expect(answer).toBe(false);
    expect(ask).toHaveBeenCalledWith("Завершить игру?\n\nВсе перейдут к итогам.");
  });

  it("tells through window.alert", () => {
    const tell = vi.spyOn(window, "alert").mockImplementation(() => undefined);
    const title = { en: "Not yet", ru: "Пока нельзя" };
    const message = { en: "Waiting for 1 player", ru: "Ещё не готовы: 1" };
    Effect.runSync(browserDialogs("en").tell(title, message));
    expect(tell).toHaveBeenCalledWith("Not yet\n\nWaiting for 1 player");
  });
});

describe("the board's cells as host picks", () => {
  const remote = {
    display: { displayId: "d", token: "t" },
    roomCode: "ABCD",
    controls: {
      actions: [],
      picks: [{ key: "1:0", label: { en: "Food · 100", ru: "Еда · 100" }, step: PICK }],
      note: null,
    },
  } satisfies HostRemote;

  it("finds a cell's pick by its key and presses its step", () => {
    const pressed: Array<HostPress> = [];
    const picks = gridPicksOf(remote, (press) => pressed.push(press), "ru");
    expect(picks("0:0")).toBeNull();
    const pick = picks("1:0");
    expect(pick?.label).toBe("Еда · 100");
    pick?.onPick();
    expect(pressed).toEqual([HostPress.Send({ step: PICK })]);
  });

  it("offers nothing on a display that may not steer", () => {
    expect(gridPicksOf(null, () => undefined, "en")("1:0")).toBeNull();
  });
});
