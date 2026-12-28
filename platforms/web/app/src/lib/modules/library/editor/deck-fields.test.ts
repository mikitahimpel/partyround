import { describe, expect, test } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/svelte";
import RegistryScope from "$lib/core/registry-scope.test-wrapper.svelte";
import { makeTestRegistry } from "$lib/core/test-registry.test-support";
import { capabilitiesAtom } from "$lib/core";
import DeckFields from "./deck-fields.svelte";

const fox = { imageId: "0b5d6c1e-1d2a-4c3b-8f4e-5a6b7c8d9e0f", alt: "A fox" };

const renderDeck = (deck: Record<string, unknown>) => {
  const { registry } = makeTestRegistry();
  registry.set(capabilitiesAtom, { imageGeneration: true });
  const content = {
    deck: { id: "zoo", title: "Zoo", locale: "en", candidates: [], clues: [], ...deck },
  };
  render(RegistryScope, {
    props: { registry, component: DeckFields, innerProps: { content, language: "en" } },
  });
  return content;
};

describe("DeckFields pictures", () => {
  test("gives every candidate word its own picture slot", () => {
    renderDeck({ candidates: ["Fox", "Owl"], pictures: [{ word: "fox", image: fox }] });
    const rows = screen.getAllByRole("listitem");
    expect(rows.map((row) => row.querySelector(".deck__word")?.textContent)).toEqual([
      "Fox",
      "Owl",
    ]);
    expect(within(rows[0]!).getByRole("button", { name: /remove picture/i })).toBeTruthy();
    expect(within(rows[1]!).getByRole("button", { name: /draw picture/i })).toBeTruthy();
  });

  test("removing a word's picture takes it out of the deck", async () => {
    const content = renderDeck({ candidates: ["Fox"], pictures: [{ word: "fox", image: fox }] });
    await fireEvent.click(screen.getByRole("button", { name: /remove picture/i }));
    expect(content.deck).not.toHaveProperty("pictures");
  });

  test("a picture leaves the deck with its word", async () => {
    const content = renderDeck({
      candidates: ["Fox", "Owl"],
      pictures: [{ word: "fox", image: fox }],
    });
    const candidates = document.querySelector<HTMLTextAreaElement>("#deck-candidates")!;
    await fireEvent.input(candidates, { target: { value: "Owl" } });
    expect(content.deck).not.toHaveProperty("pictures");
    await fireEvent.input(candidates, { target: { value: "Owl\nFox" } });
    expect(content.deck).toHaveProperty("pictures", [{ word: "Fox", image: fox }]);
  });
});
