import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { beforeAll, describe, expect, it } from "vitest";
import CommandPalette from "./command-palette.test-wrapper.svelte";

// jsdom has no layout APIs; bits-ui's command list measures itself with them.
class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeAll(() => {
  globalThis.ResizeObserver ??= NoopResizeObserver;
  Element.prototype.scrollIntoView ??= () => {};
});

function pressPaletteShortcut() {
  return fireEvent.keyDown(window, { key: "k", metaKey: true, ctrlKey: true });
}

describe("CommandPalette", () => {
  it("stays closed until the shortcut is pressed", async () => {
    render(CommandPalette);
    expect(screen.queryByText("Create room")).toBeNull();
    await pressPaletteShortcut();
    expect(await screen.findByText("Create room")).toBeTruthy();
    expect(screen.getByText("Join room by code")).toBeTruthy();
  });

  it("closes when the shortcut is pressed again", async () => {
    render(CommandPalette);
    await pressPaletteShortcut();
    await screen.findByText("Create room");
    await pressPaletteShortcut();
    // bits-ui keeps closing content mounted until its exit presence settles.
    await waitFor(() => expect(screen.queryByText("Create room")).toBeNull());
  });
});

describe("PaletteTrigger", () => {
  it("opens the palette from the header button", async () => {
    render(CommandPalette);
    await fireEvent.click(screen.getByRole("button", { name: "Search or jump to" }));
    expect(await screen.findByText("Create room")).toBeTruthy();
  });
});
