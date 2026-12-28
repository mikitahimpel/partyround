import { Atom } from "effect/reactivity";
import { Settings } from "react-native";

import { settingsStore } from "../display/settings-store.ts";
import { localeOf, readTvSettings, type TvSettings, writeTvSettings } from "./tv-settings.ts";

// NSUserDefaults falls through to the global domain, where tvOS keeps the user's languages.
const SYSTEM_LANGUAGES_KEY = "AppleLanguages";

const readSystemLanguages = (): ReadonlyArray<string> => {
  const languages: unknown = Settings.get(SYSTEM_LANGUAGES_KEY);
  return Array.isArray(languages) ? languages.filter((tag) => typeof tag === "string") : [];
};

/**
 * The Apple TV's preferred languages, most preferred first: ["ru-RU", "en-US"]. tvOS restarts
 * an app when the system language changes, so reading them once per launch is enough.
 */
export const systemLanguages = readSystemLanguages();

const keptSettingsAtom = Atom.make(readTvSettings(settingsStore)).pipe(Atom.keepAlive);

/** The TV's settings; a change is kept on the device as it is made. */
export const tvSettingsAtom = Atom.writable(
  (get) => get(keptSettingsAtom),
  (ctx, settings: TvSettings) => {
    writeTvSettings(settingsStore, settings);
    ctx.set(keptSettingsAtom, settings);
  },
);

/** Whether the settings panel is over the screen. */
export const settingsOpenAtom = Atom.make(false).pipe(Atom.keepAlive);

/** The language every screen speaks now. */
export const tvLocaleAtom = Atom.map(tvSettingsAtom, (settings) =>
  localeOf(settings, systemLanguages),
);
