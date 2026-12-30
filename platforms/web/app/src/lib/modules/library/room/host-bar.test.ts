import { describe, expect, it } from "vitest";
import {
  hostGameStep,
  hostNightStep,
  hostRoomStep,
  primaryControl,
  secondaryControl,
  type HostControls,
} from "@partyround/game-sdk";
import { barControls, confirmText } from "./host-bar";

const label = { en: "Label", ru: "Метка" };

describe("host bar", () => {
  it("leaves each moment's main game step to the game and keeps the room's and night's", () => {
    const controls: HostControls<unknown> = {
      actions: [
        primaryControl("next-round", label, hostGameStep("NextRound")),
        primaryControl("start", label, hostRoomStep({ _tag: "Start" })),
        primaryControl("next-game", label, hostNightStep("Next")),
        secondaryControl("close-question", label, hostGameStep("Close")),
        secondaryControl("end-game", label, hostRoomStep({ _tag: "End" })),
      ],
      picks: [],
      note: null,
    };
    expect(barControls(controls).map((control) => control.id)).toEqual([
      "next-game",
      "close-question",
      "end-game",
    ]);
  });

  it("asks in the reader's language", () => {
    const confirm = {
      title: { en: "End this game?", ru: "Завершить игру?" },
      message: { en: "You can resume it.", ru: "Её можно продолжить." },
      action: label,
    };
    expect(confirmText(confirm, "ru")).toBe("Завершить игру?\n\nЕё можно продолжить.");
  });
});
