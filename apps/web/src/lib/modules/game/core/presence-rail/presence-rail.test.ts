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
});
