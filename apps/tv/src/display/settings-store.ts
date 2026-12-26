import { Settings } from "react-native";

import type { KeyValueStore } from "./display-storage.ts";

export const settingsStore: KeyValueStore = {
  read: (key) => Settings.get(key),
  write: (key, value) => Settings.set({ [key]: value }),
};
