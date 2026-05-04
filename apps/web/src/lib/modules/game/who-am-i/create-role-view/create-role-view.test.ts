import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import CreateRoleWrapper from "./create-role-view.test-wrapper.svelte";

describe("CreateRoleView", () => {
  test("renders the form", () => {
    render(CreateRoleWrapper, {
      props: { sendAction: vi.fn() },
    });

    expect(screen.getByText("Create a Role")).toBeTruthy();
    expect(screen.getByText("Choose a character for another player to guess")).toBeTruthy();
    expect(screen.getByLabelText("Character Name")).toBeTruthy();
    expect(screen.getByPlaceholderText("e.g. Albert Einstein")).toBeTruthy();
  });

  test("submit button is disabled when input is empty", () => {
    render(CreateRoleWrapper, {
      props: { sendAction: vi.fn() },
    });

    expect(screen.getByText("Submit Role")).toHaveProperty("disabled", true);
  });

  test("submits the role name", async () => {
    const sendAction = vi.fn();
    render(CreateRoleWrapper, {
      props: { sendAction },
    });

    const input = screen.getByLabelText("Character Name");
    await fireEvent.input(input, { target: { value: "Albert Einstein" } });
    await fireEvent.click(screen.getByText("Submit Role"));

    expect(sendAction).toHaveBeenCalledWith("setup-role-name", { name: "Albert Einstein" });
  });

  test("shows confirmation after submission", async () => {
    render(CreateRoleWrapper, {
      props: { sendAction: vi.fn() },
    });

    const input = screen.getByLabelText("Character Name");
    await fireEvent.input(input, { target: { value: "Sherlock Holmes" } });
    await fireEvent.click(screen.getByText("Submit Role"));

    expect(screen.getByText("Role submitted! Waiting for other players...")).toBeTruthy();
  });
});
