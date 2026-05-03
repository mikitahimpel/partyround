import { describe, test, expect } from "vitest";
import { render, screen } from "@testing-library/svelte";
import AnimatedCover from "./animated-cover.svelte";

describe("AnimatedCover", () => {
  test("renders image when url is provided", () => {
    const { container } = render(AnimatedCover, {
      props: { url: "https://example.com/cover.jpg" },
    });
    expect(container.querySelector("img")).toBeTruthy();
  });

  test("sets correct src and alt on image", () => {
    render(AnimatedCover, {
      props: { url: "https://example.com/cover.jpg", alt: "Game cover" },
    });
    const img = screen.getByAltText("Game cover");
    expect(img.getAttribute("src")).toBe("https://example.com/cover.jpg");
  });

  test("uses default alt text when not provided", () => {
    const { container } = render(AnimatedCover, {
      props: { url: "https://example.com/cover.jpg" },
    });
    const img = container.querySelector("img")!;
    expect(img.getAttribute("alt")).toBe("Room cover");
  });

  test("wrapper div has aria-label matching alt", () => {
    const { container } = render(AnimatedCover, {
      props: { url: "https://example.com/cover.jpg", alt: "Custom alt" },
    });
    const wrapper = container.querySelector("[role='img']");
    expect(wrapper).toBeTruthy();
    expect(wrapper!.getAttribute("aria-label")).toBe("Custom alt");
  });

  test("renders placeholder when url is null", () => {
    const { container } = render(AnimatedCover, {
      props: { url: null },
    });
    expect(container.querySelector("img")).toBeNull();
  });

  test("renders placeholder mark when url is null", () => {
    const { container } = render(AnimatedCover, { props: { url: null } });
    expect(container.querySelector(".cover-placeholder-mark")).toBeTruthy();
  });

  test("does not render placeholder when url is provided", () => {
    const { container } = render(AnimatedCover, {
      props: { url: "https://example.com/cover.jpg" },
    });
    expect(container.querySelector(".cover-placeholder-mark")).toBeNull();
  });
});
