import type { UiLocale } from "@partyround/schema";
import type { EveningSummary } from "./evening-summary";

const MINUTE_MS = 60_000;

export interface EveningFacts {
  /** "1 January", in the page's language; null for an evening that never started. */
  readonly date: string | null;
  readonly games: number;
  /** Whole minutes from the first game's start to the last game's end, at least one. */
  readonly minutes: number | null;
}

export const eveningFactsOf = (summary: EveningSummary, locale: UiLocale): EveningFacts => {
  const { startedAt, endedAt } = summary;
  const date =
    startedAt === null
      ? null
      : new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).format(startedAt);
  const minutes =
    startedAt === null || endedAt === null
      ? null
      : Math.max(1, Math.round((endedAt - startedAt) / MINUTE_MS));
  return { date, games: summary.games.length, minutes };
};
