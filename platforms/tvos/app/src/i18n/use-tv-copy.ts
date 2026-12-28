import { useAtomValue } from "@effect/atom-react";
import type { UiLocale } from "@partyround/schema";

import { tvLocaleAtom } from "../settings/settings-atoms.ts";
import { type TvCopy, tvCopyOf } from "./tv-copy.ts";

export const useTvLocale = (): UiLocale => useAtomValue(tvLocaleAtom);

export const useTvCopy = (): TvCopy => tvCopyOf(useTvLocale());
