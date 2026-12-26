import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import CreateRoleWrapper from "./create-role-view.test-wrapper.svelte";

describe("CreateRoleView", () => {
  test("renders the role field and ideas", () => {
    render(CreateRoleWrapper, { props: { sendGame: vi.fn() } });

    expect(screen.getByLabelText("Character")).toBeTruthy();
    expect(screen.getByPlaceholderText("e.g. Albert Einstein")).toBeTruthy();
    expect(screen.getByText("Ada Lovelace")).toBeTruthy();
  });

  test("submit button is disabled when input is empty", () => {
    render(CreateRoleWrapper, { props: { sendGame: vi.fn() } });

    expect(screen.getByRole("button", { name: "Submit role" })).toHaveProperty("disabled", true);
  });

  test("submits the trimmed role name", async () => {
    const sendGame = vi.fn();
    render(CreateRoleWrapper, { props: { sendGame } });

    const input = screen.getByLabelText("Character");
    await fireEvent.input(input, { target: { value: "  Albert Einstein " } });
    await fireEvent.click(screen.getByRole("button", { name: "Submit role" }));

    expect(sendGame).toHaveBeenCalledWith({ _tag: "WriteRole", name: "Albert Einstein" });
  });

  test("an idea fills the field and reads as selected", async () => {
    render(CreateRoleWrapper, { props: { sendGame: vi.fn() } });

    const idea = screen.getByRole("button", { name: "Frida Kahlo" });
    await fireEvent.click(idea);

    expect(screen.getByLabelText("Character")).toHaveProperty("value", "Frida Kahlo");
    expect(idea.getAttribute("aria-pressed")).toBe("true");
  });
});
