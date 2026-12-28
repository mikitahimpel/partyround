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

/** Where this TV sends people on the web app. */
export const tvLinks = linksOf(appConfig.webUrl);

export const liveScreenAtom = makeLiveScreenAtom(tvLinks);

const looksByLocale = Object.fromEntries(
  uiLocales.map((locale) => [locale, statusLooksFor(appleTvSurface, locale)]),
) as Localized<StatusLooks>;

export const tvLooksFor = (locale: UiLocale): StatusLooks => looksByLocale[locale];
