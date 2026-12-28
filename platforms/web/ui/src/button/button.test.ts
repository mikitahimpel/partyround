import { render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import Button from "./button.svelte";

const label = createRawSnippet(() => ({ render: () => "<span>Start game</span>" }));

describe("Button", () => {
  it("renders a button with its variant and size classes", () => {
    render(Button, { variant: "accent", size: "lg", children: label });
    const button = screen.getByRole("button", { name: "Start game" });
    expect(button).toHaveClass("variant-accent", "size-lg");
    expect(button).toHaveAttribute("type", "button");
  });

  it("renders a disabled link without an href", () => {
    render(Button, { href: "/app", disabled: true, children: label });
    const link = screen.getByRole("link", { name: "Start game" });
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAttribute("aria-disabled", "true");
  });
});
