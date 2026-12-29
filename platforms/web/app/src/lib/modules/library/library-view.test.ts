import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { AsyncResult } from "effect/reactivity";
import type { Pack } from "@partyround/protocol-library";
import { LOADING_REVEAL_DELAY_MS } from "$lib/components/delayed-loading";
import LibraryView from "./library-view.svelte";

const renderLibrary = (packs: AsyncResult.AsyncResult<ReadonlyArray<Pack>, unknown>) =>
  render(LibraryView, {
    props: { packs, filter: undefined, onFilter: () => {}, onRetry: () => {} },
  });

afterEach(() => {
  vi.useRealTimers();
});

describe("LibraryView", () => {
  test("a refetch of an empty library keeps the empty state instead of loading", async () => {
    vi.useFakeTimers();
    renderLibrary(AsyncResult.success([], { waiting: true }));
    vi.advanceTimersByTime(LOADING_REVEAL_DELAY_MS);
    await tick();

    expect(screen.getByText("No packs yet")).toBeTruthy();
    expect(screen.queryByText("Loading…")).toBeNull();
  });

  test("the first load says it is loading only after the reveal delay", async () => {
    vi.useFakeTimers();
    renderLibrary(AsyncResult.initial(true));
    vi.advanceTimersByTime(LOADING_REVEAL_DELAY_MS - 1);
    await tick();
    expect(screen.queryByText("Loading…")).toBeNull();

    vi.advanceTimersByTime(1);
    await tick();
    expect(screen.getByText("Loading…")).toBeTruthy();
  });
});
