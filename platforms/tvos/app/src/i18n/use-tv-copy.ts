import { useAtomValue } from "@effect/atom-react";
import type { UiLocale } from "@partyround/schema";
import { createContext, useContext } from "react";

import { tvLocaleAtom } from "../settings/settings-atoms.ts";
import { type TvCopy, tvCopyOf } from "./tv-copy.ts";

// Inside a room, the language its game speaks; unset elsewhere.
const RoomLocale = createContext<UiLocale | undefined>(undefined);

/** Gives every screen under it the room's language in place of the TV's setting. */
export const RoomLocaleProvider = RoomLocale.Provider;

/** The language chosen in the TV's settings. */
export const useDeviceLocale = (): UiLocale => useAtomValue(tvLocaleAtom);

/** The language a screen speaks: its room's, or the TV's setting outside a room. */
export const useTvLocale = (): UiLocale => {
  const device = useDeviceLocale();
  return useContext(RoomLocale) ?? device;
};

export const useTvCopy = (): TvCopy => tvCopyOf(useTvLocale());
