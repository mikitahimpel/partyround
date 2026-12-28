import { afterEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import RegistryScope from "$lib/core/registry-scope.test-wrapper.svelte";
import { makeTestRegistry, type FakeFetch } from "$lib/core/test-registry.test-support";
import LinkedTvsCard from "./linked-tvs-card.svelte";

const LINKED_AT = Date.UTC(2026, 11, 28);

const renderCard = (respond: FakeFetch) => {
  const test = makeTestRegistry(respond);
  render(RegistryScope, { props: { registry: test.registry, component: LinkedTvsCard } });
  return test;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("LinkedTvsCard", () => {
  test("says how to link a TV while none is linked", async () => {
    renderCard(() => Response.json([]));
    await waitFor(() =>
      expect(
        screen.getByText("Link an Apple TV from its Settings to have it follow your rooms."),
      ).toBeTruthy(),
    );
  });

  test("lists linked TVs with the room they show, and unlinks one after confirming", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    let linked = [{ displayId: "d-1", linkedAt: LINKED_AT, roomCode: "QUIZ1" }];
    const { requests } = renderCard((request) => {
      if (request.method === "DELETE") {
        linked = [];
        return new Response(null, { status: 204 });
      }
      return Response.json(linked);
    });
    await waitFor(() => expect(screen.getByText("Apple TV")).toBeTruthy());
    expect(screen.getByText(/showing room QUIZ1/)).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "Unlink" }));
    await waitFor(() => expect(requests.some((request) => request.method === "DELETE")).toBe(true));
    const unlink = requests.find((request) => request.method === "DELETE")!;
    expect(unlink.url).toMatch(/\/display-links\/d-1$/);
    await waitFor(() => expect(screen.queryByText("Apple TV")).toBeNull());
  });

  test("keeps the TV when the host cancels", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const { requests } = renderCard(() =>
      Response.json([{ displayId: "d-1", linkedAt: LINKED_AT, roomCode: null }]),
    );
    await waitFor(() => expect(screen.getByText("Apple TV")).toBeTruthy());
    await fireEvent.click(screen.getByRole("button", { name: "Unlink" }));
    expect(requests.some((request) => request.method === "DELETE")).toBe(false);
  });
});
