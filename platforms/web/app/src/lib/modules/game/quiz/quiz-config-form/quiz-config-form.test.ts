import { describe, test, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import RegistryScope from "$lib/core/registry-scope.test-wrapper.svelte";
import { makeTestRegistry } from "$lib/core/test-registry.test-support";
import QuizConfigForm from "./quiz-config-form.svelte";

const renderForm = () => {
  const { registry } = makeTestRegistry(() => Response.json({ questions: [] }));
  render(RegistryScope, {
    props: { registry, component: QuizConfigForm, innerProps: { roomCode: "ABC123" } },
  });
};

describe("QuizConfigForm", () => {
  test("renders the quick generate card", () => {
    renderForm();

    expect(screen.getAllByText("Quick generate").length).toBeGreaterThan(0);
    expect(screen.getByText("Configure your quiz round")).toBeTruthy();
  });

  test("renders theme input", () => {
    renderForm();

    expect(screen.getByLabelText("Theme")).toBeTruthy();
    expect(screen.getByPlaceholderText("e.g. Space exploration, World War II")).toBeTruthy();
  });

  test("renders category select", () => {
    renderForm();

    expect(screen.getByLabelText("Category")).toBeTruthy();
  });

  test("renders difficulty select", () => {
    renderForm();

    expect(screen.getByLabelText("Difficulty")).toBeTruthy();
  });

  test("renders question count input", () => {
    renderForm();

    expect(screen.getByLabelText("Number of questions")).toBeTruthy();
  });

  test("generate button is disabled when theme is empty", () => {
    renderForm();

    const button = screen.getByText("Generate preview");
    expect(button).toHaveProperty("disabled", true);
  });
});

describe("QuizConfigForm chat", () => {
  const ask = async (text: string) => {
    await fireEvent.input(screen.getByLabelText("Ask for changes, add a topic, set a vibe…"), {
      target: { value: text },
    });
    await fireEvent.click(screen.getByRole("button", { name: "Send" }));
  };

  test("a chat started before a theme is typed still reaches the server", async () => {
    const { registry, requests } = makeTestRegistry(() => Response.json({ reply: "Which era?" }));
    render(RegistryScope, {
      props: { registry, component: QuizConfigForm, innerProps: { roomCode: "ABC123" } },
    });

    await ask("Something about American cinema");

    expect(await screen.findByText("Which era?")).toBeTruthy();
    const sent = requests.find((request) => request.url.endsWith("/rooms/ABC123/quiz-chat"));
    expect(sent?.body).toMatchObject({
      messages: [{ role: "user", content: "Something about American cinema" }],
      config: null,
    });
  });

  test("once a theme is typed, the chat sends the form's settings", async () => {
    const { registry, requests } = makeTestRegistry(() => Response.json({ reply: "On it." }));
    render(RegistryScope, {
      props: { registry, component: QuizConfigForm, innerProps: { roomCode: "ABC123" } },
    });

    await fireEvent.input(screen.getByLabelText("Theme"), { target: { value: "Art" } });
    await ask("Make it harder");

    expect(await screen.findByText("On it.")).toBeTruthy();
    const sent = requests.find((request) => request.url.endsWith("/rooms/ABC123/quiz-chat"));
    expect(sent?.body).toMatchObject({ config: { primaryTheme: "Art", questionCount: 10 } });
  });
});
