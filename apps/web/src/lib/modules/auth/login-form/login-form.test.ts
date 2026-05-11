import { describe, test, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import LoginFormWrapper from "./login-form.test-wrapper.svelte";
import type { SessionStore } from "$lib/core/session-store";
import type { ApiClient } from "$lib/core/api-client";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

function createMockSessionStore(): SessionStore {
  let token: string | null = null;
  let userId: string | null = null;
  return {
    getToken: () => token,
    setToken: (t: string) => {
      token = t;
    },
    getUserId: () => userId,
    setUserId: (id: string) => {
      userId = id;
    },
    clear: () => {
      token = null;
      userId = null;
    },
    getLocale: () => "en",
    setLocale: async () => {},
  };
}

function createMockApiClient(): ApiClient {
  return {
    fetch: vi.fn(),
    get: vi.fn(),
    post: vi.fn().mockResolvedValue({ token: "tok-123", user: { id: "u1" } }),
  };
}

describe("LoginForm", () => {
  test("renders login card with title", () => {
    render(LoginFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    const titles = screen.getAllByText("Host pass");
    expect(titles.length).toBeGreaterThanOrEqual(1);
  });

  test("renders email and password fields", () => {
    render(LoginFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    expect(screen.getByLabelText("Host email")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
  });

  test("renders sign up link", () => {
    render(LoginFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    expect(screen.getByText("Sign up")).toBeTruthy();
  });

  test("renders description text", () => {
    render(LoginFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    expect(
      screen.getByText(
        "Your saved rooms, prompts, and player seats are waiting for the next reveal.",
      ),
    ).toBeTruthy();
  });

  test("shows required field errors without calling the API", async () => {
    const apiClient = createMockApiClient();
    render(LoginFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient },
    });

    const submitButton = screen.getByRole("button", { name: "Enter lobby" });
    await fireEvent.submit(submitButton.closest("form")!);

    expect(await screen.findByText("Email is required")).toBeTruthy();
    expect(screen.getByText("Password is required")).toBeTruthy();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  test("validates email format before submitting", async () => {
    const apiClient = createMockApiClient();
    render(LoginFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient },
    });

    await fireEvent.input(screen.getByLabelText("Host email"), {
      target: { value: "not-an-email" },
    });
    await fireEvent.input(screen.getByLabelText("Password"), { target: { value: "password123" } });
    await fireEvent.submit(screen.getByRole("button", { name: "Enter lobby" }).closest("form")!);

    expect(await screen.findByText("Enter a valid email address")).toBeTruthy();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  test("shows authentication errors returned by the API", async () => {
    const apiClient = createMockApiClient();
    vi.mocked(apiClient.post).mockRejectedValueOnce(new Error("Invalid email or password"));
    render(LoginFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient },
    });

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
