import { describe, expect, it } from "vitest";
import {
  fetchWithTimeout,
  PACK_WRITING_TIMEOUT_MS,
  REQUEST_TIMEOUT_MS,
  timeoutFor,
} from "./api-client";

const SHORT_TIMEOUT_MS = 20;

const neverAnswers: typeof fetch = (_input, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
  });

describe("fetchWithTimeout", () => {
  it("gives up on a request that never answers", async () => {
    const request = fetchWithTimeout(SHORT_TIMEOUT_MS, neverAnswers)("https://example.test/");

    await expect(request).rejects.toMatchObject({ name: "TimeoutError" });
  });

  it("still honours the caller's abort", async () => {
    const controller = new AbortController();
    const request = fetchWithTimeout(60_000, neverAnswers)("https://example.test/", {
      signal: controller.signal,
    });
    controller.abort();

    await expect(request).rejects.toMatchObject({ name: "AbortError" });
  });
});

describe("timeoutFor", () => {
  it("waits longer for the AI to write a pack than for any other call", () => {
    expect(timeoutFor("https://partyround.day/packs/interview")).toBe(PACK_WRITING_TIMEOUT_MS);
    expect(timeoutFor(new URL("https://partyround.day/api/packs/generate"))).toBe(
      PACK_WRITING_TIMEOUT_MS,
    );
    expect(timeoutFor("https://partyround.day/packs")).toBe(REQUEST_TIMEOUT_MS);
    expect(timeoutFor(new Request("https://partyround.day/rooms"))).toBe(REQUEST_TIMEOUT_MS);
  });
});
