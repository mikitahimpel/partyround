import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, test } from "vitest";
import { demoPictureIds, pictureResolver } from "@partyround/display-model";
import { demoPictureUrls } from "./picture-urls";
import Harness from "./stage-picture.test-support.svelte";

const IMAGE_ID = "0b5d6c1e-1d2a-4c3b-8f4e-5a6b7c8d9e0f";
const resolve = pictureResolver((id) => `https://api.example/images/${id}`);

describe("StagePicture", () => {
  test("loads a pack's picture from the API with its alt text", () => {
    render(Harness, { image: { imageId: IMAGE_ID, alt: "A red fox" }, resolve });
    const image = screen.getByRole("img", { name: "A red fox" });
    expect(image).toHaveAttribute("src", `https://api.example/images/${IMAGE_ID}`);
  });

  test("draws the demo's pictures from the bundle", () => {
    render(Harness, { image: { imageId: demoPictureIds.kettle, alt: "A kettle" }, resolve });
    expect(screen.getByRole("img")).toHaveAttribute("src", demoPictureUrls.kettle);
  });

  test("leaves the stage to its text when the picture fails", async () => {
    render(Harness, { image: { imageId: IMAGE_ID, alt: "A red fox" }, resolve });
    await fireEvent.error(screen.getByRole("img"));
    expect(screen.queryByRole("img")).toBeNull();
  });

  test("draws nothing on a screen that cannot reach pictures", () => {
    render(Harness, { image: { imageId: IMAGE_ID }, resolve: undefined });
    expect(screen.queryByRole("img")).toBeNull();
  });
});
