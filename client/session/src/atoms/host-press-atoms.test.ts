import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import {
  endStep,
  HostPress,
  hostGameStep,
  hostNightStep,
  type HostConfirm,
  type HostStep,
  resumeStep,
} from "@partyround/game-sdk";
import type { Localized } from "@partyround/schema";
import {
  failureMessage,
  failureOfRejection,
  HostDialog,
  HostSender,
  HostStepFailure,
  pressHost,
} from "./host-press-atoms";

const confirm: HostConfirm = {
  title: { en: "End this game?", ru: "Завершить игру?" },
  message: { en: "Everyone goes to the results.", ru: "Все перейдут к итогам." },
  action: { en: "End game", ru: "Завершить игру" },
};

// A screen whose dialogs answer from a script and whose sender records every step.
const screen = (answers: ReadonlyArray<boolean>, failure?: HostStepFailure) => {
  const sent: Array<HostStep<unknown>> = [];
  const told: Array<Localized> = [];
  const asked: Array<HostConfirm> = [];
  const replies = [...answers];
  const run = (press: HostPress) =>
    pressHost(press).pipe(
      Effect.provideService(HostDialog, {
        confirm: (question) =>
          Effect.sync(() => {
            asked.push(question);
            return replies.shift() ?? false;
          }),
        tell: (_title, message) =>
          Effect.sync(() => {
            told.push(message);
          }),
      }),
      Effect.provideService(HostSender, {
        send: (step) =>
          Effect.suspend(() => {
            sent.push(step);
            return failure === undefined ? Effect.void : Effect.fail(failure);
          }),
      }),
    );
  return { run, sent, told, asked };
};

describe("pressing a host control", () => {
  it.effect("sends room, game and night steps as they are", () =>
    Effect.gen(function* () {
      const host = screen([]);
      const steps = [resumeStep, hostGameStep("NextQuestion"), hostNightStep("Previous")];
      for (const step of steps) yield* host.run(HostPress.Send({ step }));
      expect(host.sent).toEqual(steps);
    }),
  );

  it.effect("sends a risky step only once the system dialog says go ahead", () =>
    Effect.gen(function* () {
      const host = screen([false, true]);
      yield* host.run(HostPress.Confirm({ confirm, step: endStep }));
      yield* host.run(HostPress.Confirm({ confirm, step: endStep }));
      expect(host.asked).toEqual([confirm, confirm]);
      expect(host.sent).toEqual([endStep]);
    }),
  );

  it.effect("explains a waiting control instead of sending it", () =>
    Effect.gen(function* () {
      const host = screen([]);
      const waiting = { en: "Waiting for 1 player", ru: "Ещё не готовы: 1" };
      yield* host.run(HostPress.Explain({ message: waiting }));
      expect(host.sent).toEqual([]);
      expect(host.told).toEqual([waiting]);
    }),
  );

  it.effect("explains a refusal in the screen's words, not the server's", () =>
    Effect.gen(function* () {
      const refused = HostStepFailure.Refused({ reason: "PlayersNotReady" });
      const host = screen([], refused);
      yield* host.run(HostPress.Send({ step: endStep }));
      expect(host.told).toEqual([failureMessage(refused)]);
      expect(failureMessage(refused).ru).toBe("Ещё не все игроки готовы.");
      const notHost = failureMessage(HostStepFailure.NotHost({ reason: "NotLinked" }));
      expect(notHost.ru).toContain("Войди на этом экране");
    }),
  );

  it("reads a malformed message as a step the game cannot take", () => {
    expect(failureOfRejection("NotSeated")).toEqual(
      HostStepFailure.Refused({ reason: "NotSeated" }),
    );
    expect(failureOfRejection("MalformedMessage")).toEqual(
      HostStepFailure.Refused({ reason: "Invalid" }),
    );
  });
});
