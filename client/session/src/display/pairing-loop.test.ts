import { describe, expect, it } from "@effect/vitest";
import { Effect, Fiber, Option, Ref } from "effect";
import { TestClock } from "effect/testing";
import type { DisplayPairing, DisplayRegistration } from "@partyround/protocol-display";
import type { DisplayCredentials } from "./display-credentials";
import {
  FOLLOW_POLL_MS,
  PAIRED_POLL_MS,
  POLL_RETRY_MAX_MS,
  REVOKED_NOTICE_MS,
  runPairingLoop,
  UNPAIRED_POLL_MS,
} from "./pairing-loop";
import { initialPairing, transitionPairing } from "./pairing-machine";
import type { PairingState } from "./pairing-state";

type Answer = DisplayPairing | "forgotten" | "offline";

const registrationNumbered = (index: number): DisplayRegistration => ({
  displayId: `d-${index}`,
  token: `t-${index}`,
  pairing: { _tag: "Unpaired", code: `CODE2${index}`, expiresAt: 600_000 },
});

const settle = Effect.gen(function* () {
  for (let turn = 0; turn < 50; turn++) yield* Effect.yieldNow;
});

// Scripted server: each poll takes the next answer; the last one repeats.
const makeServer = (answers: ReadonlyArray<Answer>) =>
  Effect.gen(function* () {
    const registrations = yield* Ref.make(0);
    const polls = yield* Ref.make<ReadonlyArray<string>>([]);
    const register = Ref.updateAndGet(registrations, (count) => count + 1).pipe(
      Effect.map(registrationNumbered),
    );
    const answerAt = (index: number) => answers[Math.min(index, answers.length - 1)]!;
    const pairing = (display: DisplayCredentials) =>
      Ref.updateAndGet(polls, (seen) => [...seen, display.displayId]).pipe(
        Effect.map((seen) => answerAt(seen.length - 1)),
        Effect.flatMap((answer) => {
          if (answer === "offline") return Effect.fail("offline" as const);
          if (answer === "forgotten") return Effect.succeedNone;
          return Effect.succeed(Option.some(answer));
        }),
      );
    return { calls: { register, pairing }, registrations, polls };
  });

const startLoop = (answers: ReadonlyArray<Answer>, stored = Option.none<DisplayCredentials>()) =>
  Effect.gen(function* () {
    const server = yield* makeServer(answers);
    const state = yield* Ref.make<PairingState>(initialPairing);
    const emit = (input: Parameters<typeof transitionPairing>[1]) =>
      Ref.update(state, (current) => transitionPairing(current, input));
    const fiber = yield* Effect.forkChild(runPairingLoop({ calls: server.calls, stored, emit }));
    yield* settle;
    return { ...server, state, fiber };
  });

const advance = (millis: number) => TestClock.adjust(millis).pipe(Effect.andThen(settle));

const unpaired = (code: string): DisplayPairing => ({ _tag: "Unpaired", code, expiresAt: 600_000 });

describe("runPairingLoop", () => {
  it.effect("follows a linked host's rooms at a quicker pace than a plain pairing", () =>
    Effect.gen(function* () {
      const owner = { name: "Mikita" };
      const linked: DisplayPairing = { _tag: "Linked", owner, rooms: [] };
      const following: DisplayPairing = { _tag: "Paired", roomCode: "ROOM", owner };
      const loop = yield* startLoop([unpaired("CODE21"), linked, following]);
      yield* advance(UNPAIRED_POLL_MS);
      expect((yield* Ref.get(loop.state))._tag).toBe("Linked");
      yield* advance(UNPAIRED_POLL_MS);
      expect(yield* Ref.get(loop.state)).toEqual(
        expect.objectContaining({ _tag: "Paired", roomCode: "ROOM", owner }),
      );
      const pollsWhenFollowing = (yield* Ref.get(loop.polls)).length;
      yield* advance(FOLLOW_POLL_MS);
      expect((yield* Ref.get(loop.polls)).length).toBe(pollsWhenFollowing + 1);
      yield* Fiber.interrupt(loop.fiber);
    }),
  );

  it.effect("registers, polls the code, and slows down once paired", () =>
    Effect.gen(function* () {
      const paired: DisplayPairing = { _tag: "Paired", roomCode: "ROOM" };
      const loop = yield* startLoop([unpaired("CODE21"), paired]);
      expect((yield* Ref.get(loop.state))._tag).toBe("Unpaired");
      yield* advance(UNPAIRED_POLL_MS);
      expect(yield* Ref.get(loop.state)).toEqual(
        expect.objectContaining({ _tag: "Paired", roomCode: "ROOM" }),
      );
      const pollsWhenPaired = (yield* Ref.get(loop.polls)).length;
      yield* advance(UNPAIRED_POLL_MS);
      expect((yield* Ref.get(loop.polls)).length).toBe(pollsWhenPaired);
      yield* advance(PAIRED_POLL_MS);
      expect((yield* Ref.get(loop.polls)).length).toBe(pollsWhenPaired + 1);
      yield* Fiber.interrupt(loop.fiber);
    }),
  );

  it.effect("registers a fresh code as soon as the old one expires", () =>
    Effect.gen(function* () {
      const loop = yield* startLoop([{ _tag: "Expired" }, unpaired("CODE22")]);
      expect(yield* Ref.get(loop.registrations)).toBe(2);
      expect(yield* Ref.get(loop.state)).toEqual(
        expect.objectContaining({ _tag: "Unpaired", code: "CODE22" }),
      );
      yield* Fiber.interrupt(loop.fiber);
    }),
  );

  it.effect("shows a revoke for a moment before offering a new code", () =>
    Effect.gen(function* () {
      const loop = yield* startLoop([{ _tag: "Revoked" }, unpaired("CODE22")]);
      expect((yield* Ref.get(loop.state))._tag).toBe("Revoked");
      yield* advance(REVOKED_NOTICE_MS);
      expect((yield* Ref.get(loop.state))._tag).toBe("Unpaired");
      expect(yield* Ref.get(loop.registrations)).toBe(2);
      yield* Fiber.interrupt(loop.fiber);
    }),
  );

  it.effect("resumes stored credentials, and registers again if the server forgot them", () =>
    Effect.gen(function* () {
      const stored = Option.some({ displayId: "d-9", token: "t-9" });
      const loop = yield* startLoop(["forgotten", unpaired("CODE21")], stored);
      expect((yield* Ref.get(loop.polls))[0]).toBe("d-9");
      expect(yield* Ref.get(loop.registrations)).toBe(1);
      expect(yield* Ref.get(loop.state)).toEqual(
        expect.objectContaining({ _tag: "Unpaired", display: { displayId: "d-1", token: "t-1" } }),
      );
      yield* Fiber.interrupt(loop.fiber);
    }),
  );

  it.effect("keeps retrying while the network is down", () =>
    Effect.gen(function* () {
      const loop = yield* startLoop(["offline", "offline", unpaired("CODE21")]);
      expect((yield* Ref.get(loop.state))._tag).toBe("Unpaired");
      yield* advance(POLL_RETRY_MAX_MS * 2);
      expect((yield* Ref.get(loop.polls)).length).toBeGreaterThanOrEqual(3);
      expect((yield* Ref.get(loop.state))._tag).toBe("Unpaired");
      yield* Fiber.interrupt(loop.fiber);
    }),
  );
});
