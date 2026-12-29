import { afterEach, describe, expect, it, vi } from "vitest";
import { HostPress, type HostRemote, type HostStep } from "@partyround/client-display";
import { gridPicksOf, makeHostPress } from "./host-press";

const END: HostStep<unknown> = { _tag: "Room", command: { _tag: "End" } };
const PICK: HostStep<unknown> = { _tag: "Game", action: { _tag: "PickCell", questionId: "q1" } };

const confirm = {
  title: { en: "End this game?", ru: "Завершить игру?" },
  message: { en: "Everyone goes to the results.", ru: "Все перейдут к итогам." },
  action: { en: "End game", ru: "Завершить игру" },
};

const recorder = (refusal: string | null = null) => {
  const sent: Array<HostStep<unknown>> = [];
  const send = async (step: HostStep<unknown>) => {
    sent.push(step);
    return refusal;
  };
  return { sent, send };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("pressing a host control in a browser", () => {
  it("sends a dangerous step only once the browser's confirm says OK", async () => {
    const { sent, send } = recorder();
    const ask = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    const press = makeHostPress(send, "ru");
    press(HostPress.Confirm({ confirm, step: END }));
    press(HostPress.Confirm({ confirm, step: END }));
    await Promise.resolve();
    expect(ask).toHaveBeenCalledWith("Завершить игру?\n\nВсе перейдут к итогам.");
    expect(sent).toEqual([END]);
  });

  it("says what a waiting control waits for, and what the room refused", async () => {
    const tell = vi.spyOn(window, "alert").mockImplementation(() => undefined);
    const { send } = recorder("Not every player is ready");
    const press = makeHostPress(send, "en");
    press(HostPress.Explain({ message: { en: "Waiting for 1 player", ru: "Ждём" } }));
    press(HostPress.Send({ step: END }));
    await vi.waitFor(() => expect(tell).toHaveBeenCalledTimes(2));
    expect(tell).toHaveBeenNthCalledWith(1, "Waiting for 1 player");
    expect(tell).toHaveBeenNthCalledWith(2, "That didn't work\n\nNot every player is ready");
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

  it("finds a cell's pick by its key and sends its step", async () => {
    const { sent, send } = recorder();
    const picks = gridPicksOf(remote, makeHostPress(send, "en"), "en");
    expect(picks("0:0")).toBeNull();
    const pick = picks("1:0");
    expect(pick?.label).toBe("Food · 100");
    pick?.onPick();
    await Promise.resolve();
    expect(sent).toEqual([PICK]);
  });

  it("offers nothing on a display that may not steer", () => {
    const { send } = recorder();
    expect(gridPicksOf(null, makeHostPress(send, "en"), "en")("1:0")).toBeNull();
  });
});
