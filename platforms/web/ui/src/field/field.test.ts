import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import FieldWrapper from "./field.test-wrapper.svelte";

describe("Field", () => {
  it("labels its control", () => {
    render(FieldWrapper, {});
    expect(screen.getByLabelText("Room name")).toHaveAttribute("id", "room-name");
  });

  it("describes the control with its help text", () => {
    render(FieldWrapper, { help: "Players see this name." });
    const input = screen.getByLabelText("Room name");
    expect(input).toHaveAccessibleDescription("Players see this name.");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("shows an error in place of the help and marks the control invalid", () => {
    render(FieldWrapper, { help: "Players see this name.", error: "Enter a name." });
    const input = screen.getByLabelText("Room name");
    expect(input).toHaveAccessibleDescription("Enter a name.");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a name.");
  });
});
