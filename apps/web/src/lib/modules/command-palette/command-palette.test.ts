import { fireEvent, render, screen } from "@testing-library/svelte";
import { beforeAll, describe, expect, it } from "vitest";
import CommandPalette from "./command-palette.svelte";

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
    expect(screen.queryByText("Create room")).toBeNull();
  });
});
