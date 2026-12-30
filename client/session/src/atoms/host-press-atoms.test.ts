import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import {
  hostGameStep,
  hostNightStep,
  hostRoomStep,
  primaryControl,
  secondaryControl,
  type HostConfirm,
  type HostControl,
} from "@partyround/game-sdk";
import { HostDialog, pressHostControl, type HostSend } from "./host-press-atoms";

const label = { en: "Label", ru: "Метка" };
const confirm: HostConfirm = { title: label, message: label, action: label };

const recorder = () => {
  const sent: Array<string> = [];
  const send: HostSend<never> = {
    room: (command) => Effect.sync(() => void sent.push(`room:${command._tag}`)),
    game: (action) => Effect.sync(() => void sent.push(`game:${String(action)}`)),
    night: (move) => Effect.sync(() => void sent.push(`night:${move}`)),
  };
  return { sent, send };
};

const dialog = (answer: boolean, asked: Array<string>) =>
  HostDialog.of({
    confirm: () =>
      Effect.sync(() => {
        asked.push("confirm");
        return answer;
      }),
    explain: (message) => Effect.sync(() => void asked.push(`explain:${message.en}`)),
  });

const press = (control: HostControl<unknown>, send: HostSend<never>, answer = true) => {
  const asked: Array<string> = [];
  return pressHostControl(control, send).pipe(
    Effect.provideService(HostDialog, dialog(answer, asked)),
    Effect.as(asked),
  );
};

describe("pressing a host control", () => {
  it.effect("sends room and game steps over the socket and the night's moves over HTTP", () =>
    Effect.gen(function* () {
      const { sent, send } = recorder();
      yield* press(primaryControl("resume", label, hostRoomStep({ _tag: "Resume" })), send);
      yield* press(primaryControl("next", label, hostGameStep("NextQuestion")), send);
      yield* press(primaryControl("back", label, hostNightStep("Previous")), send);
      expect(sent).toEqual(["room:Resume", "game:NextQuestion", "night:Previous"]);
    }),
  );

  it.effect("asks before a risky step and sends nothing when the host cancels", () =>
    Effect.gen(function* () {
      const { sent, send } = recorder();
      const end = secondaryControl("end", label, hostRoomStep({ _tag: "End" }), confirm);
      const cancelled = yield* press(end, send, false);
      expect(cancelled).toEqual(["confirm"]);
      expect(sent).toEqual([]);
      yield* press(end, send, true);
      expect(sent).toEqual(["room:End"]);
    }),
  );

  it.effect("explains a waiting step instead of sending it", () =>
    Effect.gen(function* () {
      const { sent, send } = recorder();
      const waiting = { en: "Waiting for 2 players", ru: "Ждём двоих" };
      const start = primaryControl("start", label, hostRoomStep({ _tag: "Start" }), waiting);
      const asked = yield* press(start, send);
      expect(asked).toEqual(["explain:Waiting for 2 players"]);
      expect(sent).toEqual([]);
    }),
  );
});
