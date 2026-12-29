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

// The visible skeleton only; empty and error also hold a hidden copy that sizes them.
const skeletons = () =>
  document.querySelectorAll('[data-slot="state-frame-layer"] [data-slot="skeleton"]');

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

  test("the first load shows its skeleton only after the reveal delay", async () => {
    vi.useFakeTimers();
    renderLibrary(AsyncResult.initial(true));
    expect(screen.getByRole("status", { name: "Loading…" })).toHaveAttribute("aria-busy", "true");
    vi.advanceTimersByTime(LOADING_REVEAL_DELAY_MS - 1);
    await tick();
    expect(skeletons()).toHaveLength(0);

    vi.advanceTimersByTime(1);
    await tick();
    expect(skeletons().length).toBeGreaterThan(0);
  });

  test("a failed load offers a retry in place of the list", () => {
    renderLibrary(AsyncResult.fail("offline"));
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load your packs.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
