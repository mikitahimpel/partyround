import { describe, expect, it } from "vitest";
import { ChromeEvent, CURSOR_IDLE_MS, initialChrome, transitionChrome } from "./chrome-machine";

describe("display chrome", () => {
  it("hides the cursor once the pointer has been still long enough", () => {
    const shown = initialChrome(0);
    const early = transitionChrome(shown, ChromeEvent.Tick({ at: CURSOR_IDLE_MS - 1 }));
    expect(early._tag).toBe("Shown");
    const late = transitionChrome(shown, ChromeEvent.Tick({ at: CURSOR_IDLE_MS }));
    expect(late._tag).toBe("Hidden");
  });

  it("shows it again as soon as the pointer moves", () => {
    const hidden = transitionChrome(initialChrome(0), ChromeEvent.Tick({ at: CURSOR_IDLE_MS }));
    const moved = transitionChrome(hidden, ChromeEvent.PointerMoved({ at: CURSOR_IDLE_MS + 5 }));
    expect(moved).toEqual(initialChrome(CURSOR_IDLE_MS + 5));
  });
});
