import { afterEach, describe, expect, it, vi } from "vitest";

import { reveal } from "./reveal.ts";

type Callback = (entries: ReadonlyArray<{ isIntersecting: boolean }>) => void;

// jsdom has no IntersectionObserver; this one hands its callback to the test.
const installObserver = () => {
  const observer = { callback: undefined as Callback | undefined, disconnected: false };
  class FakeObserver {
    constructor(callback: Callback) {
      observer.callback = callback;
    }
    observe() {}
    disconnect() {
      observer.disconnected = true;
    }
  }
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  return observer;
};

const blockAt = (top: number) => {
  const block = document.createElement("section");
  block.innerHTML = `<h2 data-reveal>Title</h2><article data-reveal>Card</article>`;
  block.getBoundingClientRect = () => ({ top }) as DOMRect;
  return block;
};

describe("reveal", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("leaves a block that starts on the first screen alone", () => {
    installObserver();
    const block = blockAt(0);
    reveal()(block);
    const items = Array.from(block.querySelectorAll<HTMLElement>("[data-reveal]"));
    expect(items.map((item) => item.style.opacity)).toEqual(["", ""]);
  });

  it("hides the marked items below the fold and shows them once, in view", () => {
    const observer = installObserver();
    const block = blockAt(window.innerHeight + 100);
    reveal()(block);
    const items = Array.from(block.querySelectorAll<HTMLElement>("[data-reveal]"));
    expect(items.map((item) => item.style.opacity)).toEqual(["0", "0"]);

    observer.callback?.([{ isIntersecting: false }]);
    expect(items[0]?.style.opacity).toBe("0");

    observer.callback?.([{ isIntersecting: true }]);
    expect(items.map((item) => item.style.opacity)).toEqual(["", ""]);
    expect(observer.disconnected).toBe(true);
  });
});
