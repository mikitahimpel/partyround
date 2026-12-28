import { Option, Schema } from "effect";
import { BASE_LOCALE, isUiLocale, UiLocale } from "@partyround/schema";

import type { KeyValueStore } from "@partyround/client-display";

const STORAGE_KEY = "partyround.tv-settings";

/** "system" follows the Apple TV's language; a locale pins the app to it. */
export const LanguageChoice = Schema.Union([Schema.Literal("system"), UiLocale]);
export type LanguageChoice = typeof LanguageChoice.Type;

export const TvSettings = Schema.Struct({ language: LanguageChoice });
export type TvSettings = typeof TvSettings.Type;

export const defaultTvSettings: TvSettings = { language: "system" };

const SettingsJson = Schema.fromJsonString(TvSettings);
const decodeStored = Schema.decodeUnknownOption(SettingsJson);
const encodeStored = Schema.encodeSync(SettingsJson);

/** What the TV kept last time, or the defaults when nothing (or nothing readable) was kept. */
export const readTvSettings = (store: KeyValueStore): TvSettings =>
  Option.getOrElse(decodeStored(store.read(STORAGE_KEY)), () => defaultTvSettings);

export const writeTvSettings = (store: KeyValueStore, settings: TvSettings): void =>
  store.write(STORAGE_KEY, encodeStored(settings));

// "ru-RU", "ru_RU" and "ru" all name Russian; the region does not change the interface.
const languageOf = (tag: string): string => tag.split(/[-_]/)[0]?.toLowerCase() ?? "";

/** The first of the TV's preferred languages the app speaks, else English. */
export const systemLocaleOf = (preferred: ReadonlyArray<string>): UiLocale => {
  const spoken = preferred.map(languageOf).find(isUiLocale);
  return spoken ?? BASE_LOCALE;
};

export const localeOf = (settings: TvSettings, preferred: ReadonlyArray<string>): UiLocale =>
  settings.language === "system" ? systemLocaleOf(preferred) : settings.language;
