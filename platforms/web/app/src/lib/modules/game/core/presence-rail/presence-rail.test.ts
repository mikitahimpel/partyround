import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/svelte";
import PresenceRail from "./presence-rail.svelte";

describe("PresenceRail", () => {
  const items = [
    {
      id: "alice",
      displayName: "Alice",
      isCurrent: true,
      isAdmin: true,
      state: true,
    },
    {
      id: "bob",
      displayName: "Bob",
      isCurrent: false,
      state: false,
    },
  ];

  test("renders visible ready and waiting status labels", () => {
    render(PresenceRail, {
      props: {
        mode: "ready",
        layout: "rail",
        items,
      },
    });

    expect(screen.getByLabelText("Live presence")).toBeTruthy();
    expect(screen.getAllByText("ready").length).toBeGreaterThan(0);
    expect(screen.getByText("waiting")).toBeTruthy();
  });

  test("renders mode-specific active labels", () => {
    render(PresenceRail, {
      props: {
        mode: "answered",
        layout: "strip",
        items,
      },
    });

    expect(screen.getAllByText("Answered").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Answered: Progress")).toBeTruthy();
    expect(screen.getByText("waiting")).toBeTruthy();
  });

  test("renders custom ready counter values without padding", () => {
    render(PresenceRail, {
      props: {
        mode: "ready",
        layout: "rail",
        items: items.slice(0, 1),
        label: "Players",
        counterCurrent: 1,
        counterTotal: 2,
      },
    });

    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
    expect(screen.getByText("Players")).toBeTruthy();
  });
});
