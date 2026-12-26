import { describe, test, expect } from "vitest";
import { render, screen } from "@testing-library/svelte";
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

    expect(screen.getByLabelText("Number of Questions")).toBeTruthy();
  });

  test("generate button is disabled when theme is empty", () => {
    renderForm();

    const button = screen.getByText("Generate preview");
    expect(button).toHaveProperty("disabled", true);
  });
});
