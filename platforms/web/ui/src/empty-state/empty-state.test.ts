import { render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import EmptyState from "./empty-state.svelte";

const action = createRawSnippet(() => ({ render: () => "<a href='/new'>Create a pack</a>" }));

describe("EmptyState", () => {
  it("shows a title, a line and a real action", () => {
    render(EmptyState, {
      title: "No Signal packs yet",
      description: "Make one to load it here.",
      layout: "row",
      action,
    });
    expect(screen.getByText("No Signal packs yet")).toBeInTheDocument();
    expect(screen.getByText("Make one to load it here.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create a pack" })).toHaveAttribute("href", "/new");
  });

  it("announces an error state", () => {
    render(EmptyState, { title: "Rooms did not load", tone: "danger" });
    expect(screen.getByRole("alert")).toHaveTextContent("Rooms did not load");
  });
});
