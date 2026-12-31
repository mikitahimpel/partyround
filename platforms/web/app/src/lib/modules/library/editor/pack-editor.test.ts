import { describe, expect, test } from "vitest";
import { render, screen, waitFor } from "@testing-library/svelte";
import RegistryScope from "$lib/core/registry-scope.test-wrapper.svelte";
import { makeTestRegistry } from "$lib/core/test-registry.test-support";
import { emptyDraft } from "../pack-draft";
import PackEditor from "./pack-editor.svelte";

const TITLE_MESSAGE = "Give the pack a title";
const ROLE_MESSAGE = "Fill in the name";

const renderEditor = (issues: ReadonlyArray<{ path: Array<string | number>; message: string }>) => {
  const { registry } = makeTestRegistry(() => Response.json({}));
  const noop = () => undefined;
  render(RegistryScope, {
    props: {
      registry,
      component: PackEditor,
      innerProps: {
        draft: emptyDraft("who-am-i", "en"),
        version: 0,
        issues,
        saving: false,
        generating: false,
        isNew: true,
        onSave: noop,
        onImport: noop,
        onExport: noop,
      },
    },
  });
};

describe("PackEditor", () => {
  test("shows a missing title on the title field and moves focus there", async () => {
    renderEditor([
      { path: ["title"], message: TITLE_MESSAGE },
      { path: ["content", "roles", 0, "name"], message: ROLE_MESSAGE },
    ]);
    const title = screen.getByRole("textbox", { name: /title/i });
    expect(title.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText(TITLE_MESSAGE)).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(title));
    // The field announces its own error; the list under the content holds the rest.
    const list = screen
      .getAllByRole("alert")
      .find((alert) => alert.textContent?.includes(ROLE_MESSAGE));
    expect(list?.textContent).not.toContain(TITLE_MESSAGE);
  });

  test("leaves the title field alone when only the content has problems", () => {
    renderEditor([{ path: ["content", "roles", 0, "name"], message: ROLE_MESSAGE }]);
    const title = screen.getByRole("textbox", { name: /title/i });
    expect(title.getAttribute("aria-invalid")).toBeNull();
    expect(screen.getByRole("alert").textContent).toContain(ROLE_MESSAGE);
  });
});
