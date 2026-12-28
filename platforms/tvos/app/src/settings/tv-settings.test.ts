import { describe, expect, it } from "@effect/vitest";
import type { KeyValueStore } from "@partyround/client-display";

import {
  defaultTvSettings,
  localeOf,
  readTvSettings,
  systemLocaleOf,
  writeTvSettings,
} from "./tv-settings.ts";

const memoryStore = (seed: Record<string, unknown> = {}): KeyValueStore => {
  const values = new Map(Object.entries(seed));
  return { read: (key) => values.get(key), write: (key, value) => void values.set(key, value) };
};

describe("TV settings", () => {
  it("starts on the system language when nothing was kept", () => {
    expect(readTvSettings(memoryStore())).toEqual(defaultTvSettings);
  });

  it("keeps a chosen language across restarts", () => {
    const store = memoryStore();
    writeTvSettings(store, { language: "ru" });
    expect(readTvSettings(store)).toEqual({ language: "ru" });
  });

  it("falls back to the defaults when the kept value is unreadable", () => {
    const store = memoryStore({ "partyround.tv-settings": '{"language":"klingon"}' });
    expect(readTvSettings(store)).toEqual(defaultTvSettings);
  });
});

describe("language", () => {
  it("follows the first system language the app speaks", () => {
    expect(systemLocaleOf(["ru-RU", "en-US"])).toBe("ru");
    expect(systemLocaleOf(["de-DE", "ru_RU"])).toBe("ru");
    expect(systemLocaleOf(["en-GB"])).toBe("en");
  });

  it("falls back to English when the TV speaks nothing the app does", () => {
    expect(systemLocaleOf(["de-DE", "fr-FR"])).toBe("en");
    expect(systemLocaleOf([])).toBe("en");
  });

  it("lets a chosen language win over the system's", () => {
    expect(localeOf({ language: "en" }, ["ru-RU"])).toBe("en");
    expect(localeOf({ language: "system" }, ["ru-RU"])).toBe("ru");
  });
});
