import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// canvas-confetti schedules requestAnimationFrame callbacks against a canvas it creates
// on mount. In jsdom the canvas has no 2D context, so the running rAF throws after the
// component unmounts. Stub the default export to a no-op for tests.
vi.mock("canvas-confetti", () => ({
  default: () => {},
}));

// jsdom does not implement Element.animate, which Svelte's `transition:` directives call.
// Components using `transition:slide` / `transition:fade` would otherwise throw. Stub it
// to return a no-op animation that resolves immediately.
if (!HTMLElement.prototype.animate) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  HTMLElement.prototype.animate = function () {
    return {
      cancel: () => {},
      finish: () => {},
      finished: Promise.resolve(),
      addEventListener: () => {},
      removeEventListener: () => {},
      onfinish: null,
      oncancel: null,
      play: () => {},
      pause: () => {},
      reverse: () => {},
      currentTime: 0,
      playState: "finished",
    } as unknown as Animation;
  };
}
