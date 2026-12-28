import { render, screen } from "@testing-library/svelte";
import { describe, expect, test } from "vitest";
import { browserSurface, demoScript, statusLooksFor, TvScreen } from "@partyround/client-display";
import DisplayView from "./display-view.svelte";

const NOW = 1_000_000;
// Thirty-odd full screens render one after another in jsdom.
const DEMO_TIMEOUT_MS = 30_000;
const looks = statusLooksFor(browserSurface, "en");

const renderScreen = (current: TvScreen, demoUrl: string | null = null) =>
  render(DisplayView, { screen: current, now: NOW, looks, demoUrl });

describe("DisplayView", () => {
  test(
    "draws every beat of the demo",
    () => {
      for (const beat of demoScript) {
        const { unmount } = renderScreen(beat.show(NOW));
        unmount();
      }
    },
    DEMO_TIMEOUT_MS,
  );

  test("asks for the pairing code and offers the demo", () => {
    const pairing = TvScreen.Pairing({
      code: "K7Q2",
      pairUrl: "https://partyround.day/app/pair?code=K7Q2",
      expiresAt: NOW + 65_000,
    });
    renderScreen(pairing, "/display?demo=1");
    expect(screen.getByText("K7Q2")).toBeInTheDocument();
    expect(screen.getByText(/1:05/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /demo/i })).toHaveAttribute("href", "/display?demo=1");
  });

  test("names this screen when the host disconnects it", () => {
    renderScreen(TvScreen.Revoked());
    expect(screen.getByText("This screen was disconnected")).toBeInTheDocument();
  });
});
