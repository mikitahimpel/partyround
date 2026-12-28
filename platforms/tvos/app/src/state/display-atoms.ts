import {
  appleTvSurface,
  linksOf,
  makeDisplayModeAtom,
  makeLiveScreenAtom,
  modeOfName,
  statusLooksFor,
  type StatusLooks,
} from "@partyround/client-display";

import { type Localized, type UiLocale, uiLocales } from "@partyround/schema";

import { appConfig } from "../config/app-config.ts";

export const displayModeAtom = makeDisplayModeAtom(modeOfName(appConfig.startsIn));

export const liveScreenAtom = makeLiveScreenAtom(linksOf(appConfig.webUrl));

const looksByLocale = Object.fromEntries(
  uiLocales.map((locale) => [locale, statusLooksFor(appleTvSurface, locale)]),
) as Localized<StatusLooks>;

export const tvLooksFor = (locale: UiLocale): StatusLooks => looksByLocale[locale];
