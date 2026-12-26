import { describe, expect, it } from "@effect/vitest";

import { joinUrlOf, pairUrlOf, readAppConfig } from "./app-config.ts";

describe("app config", () => {
  it("defaults to the local web app and its proxied API", () => {
    expect(readAppConfig({})).toEqual({
      webUrl: "http://localhost:5173",
      apiUrl: "http://localhost:5173/api",
      startsIn: "live",
    });
  });

  it("derives the API from the web origin unless it is set", () => {
    const config = readAppConfig({ webUrl: "https://partyround.app/" });
    expect(config.apiUrl).toBe("https://partyround.app/api");
    const split = readAppConfig({ webUrl: "https://a.test", apiUrl: "https://api.test/v1/" });
    expect(split.apiUrl).toBe("https://api.test/v1");
  });

  it("refuses a URL that is not http or https", () => {
    expect(() => readAppConfig({ webUrl: "partyround.app" })).toThrow();
    expect(() => readAppConfig({ display: "kiosk" })).toThrow();
  });

  it("builds the links phones open from the web origin", () => {
    const config = readAppConfig({ webUrl: "https://partyround.app", display: "demo" });
    expect(pairUrlOf(config, "K7 Q2")).toBe("https://partyround.app/app/pair?code=K7%20Q2");
    expect(joinUrlOf(config, "ABCD")).toBe("https://partyround.app/join/ABCD");
    expect(config.startsIn).toBe("demo");
  });
});
