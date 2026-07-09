import { render, screen } from "@testing-library/svelte";
import { describe, expect, test } from "vitest";
import HeaderTestWrapper from "./header.test-wrapper.svelte";

describe("Header", () => {
  test("keeps accessible names on icon-only mobile actions", () => {
    render(HeaderTestWrapper);

    expect(screen.getByRole("link", { name: "Rooms" }).getAttribute("aria-label")).toBe("Rooms");
    expect(screen.getByRole("button", { name: "Sign out" }).getAttribute("aria-label")).toBe(
      "Sign out",
    );
  });
});
