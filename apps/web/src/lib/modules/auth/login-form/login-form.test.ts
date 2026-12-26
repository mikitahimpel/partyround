import { describe, test, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import RegistryScope from "$lib/core/registry-scope.test-wrapper.svelte";
import { makeTestRegistry, type FakeFetch } from "$lib/core/test-registry.test-support";
import LoginForm from "./login-form.svelte";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));



const renderForm = (props: Record<string, unknown> = {}, respond?: FakeFetch) => {
  const test = makeTestRegistry(respond);
  render(RegistryScope, {
    props: { registry: test.registry, component: LoginForm, innerProps: props },
  });
  return test;
};

describe("LoginForm", () => {
  test("renders login card with title", () => {
    renderForm();

    const titles = screen.getAllByText("Log in");
    expect(titles.length).toBeGreaterThanOrEqual(1);
  });

  test("renders email and password fields", () => {
    renderForm();

    expect(screen.getByLabelText("Host email")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
  });

  test("renders sign up link", () => {
    renderForm();

    expect(screen.getByText("Sign up")).toBeTruthy();
  });

  test("renders description text", () => {
    renderForm();

    expect(
      screen.getByText(
        "Your saved rooms, prompts, and player seats are waiting for the next reveal.",
      ),
    ).toBeTruthy();
  });

  test("renders submit helper requirements", () => {
    renderForm();

    const helper = screen.getByText("Enter a valid host email and password to continue.");
    const submitButton = screen.getByRole("button", { name: "Enter lobby" });
    expect(helper).toBeTruthy();
    expect(submitButton.getAttribute("aria-describedby")).toBe(helper.id);
  });

  test("submit button is disabled until required fields have values", async () => {
    renderForm();

    const submitButton = screen.getByRole("button", { name: "Enter lobby" });
    expect(submitButton).toHaveProperty("disabled", true);

    await fireEvent.input(screen.getByLabelText("Host email"), {
      target: { value: "host@example.com" },
    });
    await fireEvent.input(screen.getByLabelText("Password"), { target: { value: "password123" } });

    await waitFor(() => expect(submitButton).toHaveProperty("disabled", false));
  });

  test("preserves return intent on the sign up link", () => {
    renderForm({ redirectTo: "/app/room/create?mode=quiz" });

    expect(screen.getByRole("link", { name: "Sign up" }).getAttribute("href")).toBe(
      "/signup?redirectTo=%2Fapp%2Froom%2Fcreate%3Fmode%3Dquiz",
    );
  });

  test("shows required field errors without calling the API", async () => {
    const { requests } = renderForm();

    const submitButton = screen.getByRole("button", { name: "Enter lobby" });
    await fireEvent.submit(submitButton.closest("form")!);

    expect(await screen.findByText("Email is required")).toBeTruthy();
    expect(screen.getByText("Password is required")).toBeTruthy();
    expect(requests).toHaveLength(0);
  });

  test("validates email format before submitting", async () => {
    const { requests } = renderForm();

    await fireEvent.input(screen.getByLabelText("Host email"), {
      target: { value: "not-an-email" },
    });
    await fireEvent.input(screen.getByLabelText("Password"), { target: { value: "password123" } });
    await fireEvent.submit(screen.getByRole("button", { name: "Enter lobby" }).closest("form")!);

    expect(await screen.findByText("Enter a valid email address")).toBeTruthy();
    expect(requests).toHaveLength(0);
  });

  test("shows authentication errors returned by the API", async () => {
    renderForm({}, () => Response.json({ message: "Invalid email or password" }, { status: 401 }));

    await fireEvent.input(screen.getByLabelText("Host email"), {
      target: { value: "host@example.com" },
    });
    await fireEvent.input(screen.getByLabelText("Password"), { target: { value: "password123" } });
    await fireEvent.submit(screen.getByRole("button", { name: "Enter lobby" }).closest("form")!);

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toContain("Invalid email or password"),
    );
  });
});
