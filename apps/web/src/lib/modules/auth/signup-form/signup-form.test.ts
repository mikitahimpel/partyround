import { describe, test, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import SignupFormWrapper from "./signup-form.test-wrapper.svelte";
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
    post: vi.fn().mockResolvedValue({ token: "tok-456", user: { id: "u2" } }),
  };
}

describe("SignupForm", () => {
  test("renders sign up card with title", () => {
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    const titles = screen.getAllByText("Create host pass");
    expect(titles.length).toBeGreaterThanOrEqual(1);
  });

  test("renders name, email, and password fields", () => {
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    expect(screen.getByLabelText("Host name")).toBeTruthy();
    expect(screen.getByLabelText("Host email")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
  });

  test("renders description text", () => {
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    expect(
      screen.getByText("Create a profile, open a room, and invite friends into the first reveal."),
    ).toBeTruthy();
  });

  test("renders submit helper requirements", () => {
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    const helper = screen.getByText("Add a host name, valid email, and 6+ character password.");
    const submitButton = screen.getByRole("button", { name: "Create host pass" });
    expect(helper).toBeTruthy();
    expect(submitButton.getAttribute("aria-describedby")).toBe(helper.id);
  });

  test("submit button is disabled until required fields have values", async () => {
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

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
    render(SignupFormWrapper, {
      props: {
        sessionStore: createMockSessionStore(),
        apiClient: createMockApiClient(),
        redirectTo: "/app/room/create?mode=quiz",
      },
    });

    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe(
      "/login?redirectTo=%2Fapp%2Froom%2Fcreate%3Fmode%3Dquiz",
    );
  });

  test("renders login link", () => {
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    expect(screen.getByText("Sign in")).toBeTruthy();
  });

  test("shows required field errors without calling the API", async () => {
    const apiClient = createMockApiClient();
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient },
    });

    await fireEvent.submit(
      screen.getByRole("button", { name: "Create host pass" }).closest("form")!,
    );

    expect(await screen.findByText("Name is required")).toBeTruthy();
    expect(screen.getByText("Email is required")).toBeTruthy();
    expect(screen.getByText("Password is required")).toBeTruthy();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  test("validates email and password rules before submitting", async () => {
    const apiClient = createMockApiClient();
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient },
    });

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
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  test("shows signup errors returned by the API", async () => {
    const apiClient = createMockApiClient();
    vi.mocked(apiClient.post).mockRejectedValueOnce(new Error("Email is already in use"));
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient },
    });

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
