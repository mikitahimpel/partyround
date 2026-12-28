import { Settings } from "react-native";

import type { KeyValueStore } from "@partyround/client-display";

export const settingsStore: KeyValueStore = {
  read: (key) => Settings.get(key),
  write: (key, value) => Settings.set({ [key]: value }),
};
