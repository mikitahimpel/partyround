import { describe, expect, test } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import PackImage from "./pack-image.svelte";

const IMAGE_ID = "0b5d6c1e-1d2a-4c3b-8f4e-5a6b7c8d9e0f";

describe("PackImage", () => {
  test("loads the picture from the API with its alt text", () => {
    render(PackImage, { props: { image: { imageId: IMAGE_ID, alt: "A red fox" } } });
    const image = screen.getByRole("img", { name: "A red fox" });
    expect(image.getAttribute("src")).toContain(`/images/${IMAGE_ID}`);
  });

  test("falls back to the item's text for alt", () => {
    render(PackImage, { props: { image: { imageId: IMAGE_ID }, fallbackAlt: "France" } });
    expect(screen.getByRole("img", { name: "France" })).toBeTruthy();
  });

  test("disappears when the picture fails, leaving no broken icon", async () => {
    render(PackImage, { props: { image: { imageId: IMAGE_ID, alt: "A red fox" } } });
    await fireEvent.error(screen.getByRole("img"));
    expect(screen.queryByRole("img")).toBeNull();
  });

  test("renders nothing without a picture", () => {
    const { container } = render(PackImage, { props: { image: undefined } });
    expect(container.querySelector("img")).toBeNull();
  });
});
