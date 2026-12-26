import { describe, expect, it } from "@effect/vitest";

import { DisplayMode, DisplayModeEvent, modeOfName, transitionMode } from "./display-mode.ts";

describe("display mode", () => {
  it("starts in the mode the config names", () => {
    expect(modeOfName("live")).toEqual(DisplayMode.Live());
    expect(modeOfName("demo")).toEqual(DisplayMode.Demo());
  });

  it("moves between live and demo on request", () => {
    const demo = transitionMode(DisplayMode.Live(), DisplayModeEvent.StartDemo());
    expect(demo).toEqual(DisplayMode.Demo());
    expect(transitionMode(demo, DisplayModeEvent.ExitDemo())).toEqual(DisplayMode.Live());
  });
});
