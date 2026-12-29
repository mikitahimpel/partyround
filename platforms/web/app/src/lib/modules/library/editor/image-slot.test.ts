import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import RegistryScope from "$lib/core/registry-scope.test-wrapper.svelte";
import { makeTestRegistry } from "$lib/core/test-registry.test-support";
import { capabilitiesAtom } from "$lib/core";
import ImageSlot from "./image-slot.svelte";

const IMAGE_ID = "0b5d6c1e-1d2a-4c3b-8f4e-5a6b7c8d9e0f";

const stored = {
  id: IMAGE_ID,
  contentType: "image/png",
  size: 100,
  width: 320,
  height: 240,
  alt: "A lighthouse at dusk",
  source: "generated",
  createdAt: 1,
};

const renderSlot = (
  props: Record<string, unknown>,
  respond = () => Response.json(stored),
  imageGeneration = true,
) => {
  const { registry, requests } = makeTestRegistry(respond);
  registry.set(capabilitiesAtom, { imageGeneration });
  const onChange = vi.fn();
  render(RegistryScope, {
    props: {
      registry,
      component: ImageSlot,
      innerProps: { uploadKey: `slot-${Math.random()}`, image: undefined, onChange, ...props },
    },
  });
  return { onChange, requests };
};

describe("ImageSlot", () => {
  test("draws a picture from the item's text and hands back its ref", async () => {
    const { onChange, requests } = renderSlot({ prompt: "A lighthouse at dusk" });
    await fireEvent.click(screen.getByRole("button", { name: /draw picture/i }));
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({ imageId: IMAGE_ID, alt: "A lighthouse at dusk" }),
    );
    expect(requests[0]).toMatchObject({
      method: "POST",
      url: "http://localhost/api/images/generate",
      body: { prompt: "A lighthouse at dusk" },
    });
  });

  test("cannot draw before the item has text", () => {
    renderSlot({ prompt: "  " });
    expect(screen.getByRole("button", { name: /draw picture/i })).toHaveProperty("disabled", true);
  });

  test("says why a file is refused before uploading it", async () => {
    const { onChange, requests } = renderSlot({ prompt: "Fox" });
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
    const svg = new File(["<svg/>"], "fox.svg", { type: "image/svg+xml" });
    await fireEvent.change(input, { target: { files: [svg] } });
    expect(await screen.findByText("Pictures must be PNG, JPEG, WebP or GIF")).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
    expect(requests).toHaveLength(0);
    await fireEvent.click(screen.getByRole("button", { name: /dismiss/i }));
    expect(screen.queryByText("Pictures must be PNG, JPEG, WebP or GIF")).toBeNull();
  });

  test("shows a failed drawing in words, not a broken picture", async () => {
    renderSlot({ prompt: "Fox" }, () =>
      Response.json({ _tag: "ServiceUnavailable", message: "down" }, { status: 503 }),
    );
    await fireEvent.click(screen.getByRole("button", { name: /draw picture/i }));
    expect(await screen.findByText(/could not be drawn/i)).toBeTruthy();
  });

  test("edits alt text and removes a picture", async () => {
    const { onChange } = renderSlot({ prompt: "Fox", image: { imageId: IMAGE_ID, alt: "Fox" } });
    await fireEvent.input(screen.getByRole("textbox", { name: /describe the picture/i }), {
      target: { value: "A red fox" },
    });
    expect(onChange).toHaveBeenLastCalledWith({ imageId: IMAGE_ID, alt: "A red fox" });
    await fireEvent.click(screen.getByRole("button", { name: /remove picture/i }));
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });
  test("offers only uploads when the API has no image model", () => {
    renderSlot({ prompt: "A lighthouse at dusk" }, undefined, false);

    expect(screen.queryByRole("button", { name: /draw picture/i })).toBeNull();
    expect(screen.getByRole("button", { name: /add picture/i })).toBeTruthy();
  });
});
