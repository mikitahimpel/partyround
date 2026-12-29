import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { AtomRegistry } from "effect/reactivity";
import { WRITING_DELAY_MS, WRITING_STEP_MS } from "../library/writing-progress";
import { httpTransportAtom } from "./api-client";
import { copiedAtom, copiedNoticeAtom, COPIED_NOTICE_MS } from "./copy-notice-atoms";
import { delayPassedAtom } from "./delay-atoms";
import { interviewBriefAtom, interviewTurnAtom, writingProgressAtom } from "./pack-interview-atoms";
import { sessionConfigAtom } from "./session-config";

// A model that never answers: the turn keeps running for as long as the test needs.
const pendingFetch: typeof fetch = () => new Promise(() => {});

const makeRegistry = () =>
  AtomRegistry.make({
    initialValues: [
      [
        httpTransportAtom,
        Layer.merge(FetchHttpClient.layer, Layer.succeed(FetchHttpClient.Fetch, pendingFetch)),
      ],
      [sessionConfigAtom, { apiUrl: "http://localhost/api" }],
    ],
  });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("writingProgressAtom", () => {
  it("is idle until a turn runs, then types, then walks the writing steps", async () => {
    const registry = makeRegistry();
    const progress = writingProgressAtom("quiz");
    registry.mount(progress);
    expect(registry.get(progress)._tag).toBe("Idle");

    registry.set(interviewTurnAtom("quiz"), { locale: "en", text: "Kids" });
    await vi.advanceTimersByTimeAsync(0);
    expect(registry.get(progress)._tag).toBe("Typing");

    await vi.advanceTimersByTimeAsync(WRITING_DELAY_MS + WRITING_STEP_MS);
    expect(registry.get(progress)).toEqual({ _tag: "Writing", step: 1 });
  });
});

describe("interviewBriefAtom", () => {
  it("counts the host's words as soon as they are sent", async () => {
    const registry = makeRegistry();
    registry.mount(interviewBriefAtom("quiz"));
    expect(registry.get(interviewBriefAtom("quiz")).canWriteNow).toBe(false);
    registry.set(interviewTurnAtom("quiz"), { locale: "en", text: "Kids" });
    await vi.advanceTimersByTimeAsync(0);
    expect(registry.get(interviewBriefAtom("quiz")).canWriteNow).toBe(true);
  });
});

describe("delayPassedAtom", () => {
  it("turns true once the delay has passed", async () => {
    const registry = makeRegistry();
    const passed = delayPassedAtom(5000);
    registry.mount(passed);
    expect(registry.get(passed)).toBe(false);
    await vi.advanceTimersByTimeAsync(4999);
    expect(registry.get(passed)).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(registry.get(passed)).toBe(true);
  });
});

describe("copiedNoticeAtom", () => {
  it("says copied for a moment, and a second copy restarts the moment", async () => {
    const registry = makeRegistry();
    const flag = copiedAtom("invite");
    const notice = copiedNoticeAtom("invite");
    registry.mount(notice);

    registry.set(notice, undefined);
    expect(registry.get(flag)).toBe(true);
    await vi.advanceTimersByTimeAsync(COPIED_NOTICE_MS - 500);
    registry.set(notice, undefined);
    await vi.advanceTimersByTimeAsync(COPIED_NOTICE_MS - 500);
    expect(registry.get(flag)).toBe(true);
    await vi.advanceTimersByTimeAsync(500);
    expect(registry.get(flag)).toBe(false);
  });
});
