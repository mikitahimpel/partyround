import {
  appleTvSurface,
  linksOf,
  makeDisplayModeAtom,
  makeLiveScreenAtom,
  modeOfName,
  statusLooksFor,
} from "@partyround/client-display";

import { appConfig } from "../config/app-config.ts";

export const displayModeAtom = makeDisplayModeAtom(modeOfName(appConfig.startsIn));

export const liveScreenAtom = makeLiveScreenAtom(linksOf(appConfig.webUrl));

export const tvLooks = statusLooksFor(appleTvSurface);
