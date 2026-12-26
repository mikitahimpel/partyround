import { describe, test, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import RegistryScope from "$lib/core/registry-scope.test-wrapper.svelte";
import { makeTestRegistry, type FakeFetch } from "$lib/core/test-registry.test-support";
import SignupForm from "./signup-form.svelte";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));



const renderForm = (props: Record<string, unknown> = {}, respond?: FakeFetch) => {
  const test = makeTestRegistry(respond);
  render(RegistryScope, {
    props: { registry: test.registry, component: SignupForm, innerProps: props },
  });
  return test;
};

describe("SignupForm", () => {
  test("renders sign up card with title", () => {
    renderForm();

    const titles = screen.getAllByText("Create host pass");
    expect(titles.length).toBeGreaterThanOrEqual(1);
  });

  test("renders name, email, and password fields", () => {
    renderForm();

    expect(screen.getByLabelText("Host name")).toBeTruthy();
    expect(screen.getByLabelText("Host email")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
  });

  test("renders description text", () => {
    renderForm();

    expect(
      screen.getByText("Create a profile, open a room, and invite friends into the first reveal."),
    ).toBeTruthy();
  });

  test("renders submit helper requirements", () => {
    renderForm();

    const helper = screen.getByText("Add a host name, valid email, and 6+ character password.");
    const submitButton = screen.getByRole("button", { name: "Create host pass" });
    expect(helper).toBeTruthy();
    expect(submitButton.getAttribute("aria-describedby")).toBe(helper.id);
  });

  test("submit button is disabled until required fields have values", async () => {
    renderForm();

    const submitButton = screen.getByRole("button", { name: "Create host pass" });
    expect(submitButton).toHaveProperty("disabled", true);

    await fireEvent.input(screen.getByLabelText("Host name"), { target: { value: "Mikita" } });
    await fireEvent.input(screen.getByLabelText("Host email"), {
      target: { value: "host@example.com" },
    });
    await fireEvent.input(screen.getByLabelText("Password"), { target: { value: "password123" } });

    await waitFor(() => expect(submitButton).toHaveProperty("disabled", false));
  });

  test("preserves return intent on the login link", () => {
    renderForm({ redirectTo: "/app/room/create?mode=quiz" });

    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe(
      "/login?redirectTo=%2Fapp%2Froom%2Fcreate%3Fmode%3Dquiz",
    );
  });

  test("renders login link", () => {
    renderForm();

    expect(screen.getByText("Sign in")).toBeTruthy();
  });

  test("shows required field errors without calling the API", async () => {
    const { requests } = renderForm();

    await fireEvent.submit(
      screen.getByRole("button", { name: "Create host pass" }).closest("form")!,
    );

    expect(await screen.findByText("Name is required")).toBeTruthy();
    expect(screen.getByText("Email is required")).toBeTruthy();
    expect(screen.getByText("Password is required")).toBeTruthy();
    expect(requests).toHaveLength(0);
  });

  test("validates email and password rules before submitting", async () => {
    const { requests } = renderForm();

    await fireEvent.input(screen.getByLabelText("Host name"), { target: { value: "A" } });
    await fireEvent.input(screen.getByLabelText("Host email"), {
      target: { value: "not-an-email" },
    });
    await fireEvent.input(screen.getByLabelText("Password"), { target: { value: "123" } });
    await fireEvent.submit(
      screen.getByRole("button", { name: "Create host pass" }).closest("form")!,
    );

    expect(await screen.findByText("Name must be at least 2 characters")).toBeTruthy();
    expect(screen.getByText("Enter a valid email address")).toBeTruthy();
    expect(screen.getByText("Password must be at least 6 characters")).toBeTruthy();
    expect(requests).toHaveLength(0);
  });

  test("shows signup errors returned by the API", async () => {
    renderForm({}, () => Response.json({ message: "Email is already in use" }, { status: 401 }));

    await fireEvent.input(screen.getByLabelText("Host name"), { target: { value: "Mikita" } });
    await fireEvent.input(screen.getByLabelText("Host email"), {
      target: { value: "host@example.com" },
    });
    await fireEvent.input(screen.getByLabelText("Password"), { target: { value: "password123" } });
    await fireEvent.submit(
      screen.getByRole("button", { name: "Create host pass" }).closest("form")!,
    );

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toContain("Email is already in use"),
    );
  });
});
