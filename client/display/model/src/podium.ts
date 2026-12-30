import { type Place, type Ranked, rankByScore, splitPodium } from "@partyround/game-sdk";
import { totalPoints } from "@partyround/game-sdk/screen";
import { type Localized, pluralOf, type UiLocale } from "@partyround/schema";

import type { BoardRow } from "./board.ts";

export type ScoredRow = BoardRow & { readonly score: number };

export type PodiumPlace = Place<ScoredRow>;

export type RankedRow = Ranked<ScoredRow>;

const scoredRow = (row: BoardRow): ScoredRow => ({ ...row, score: row.points ?? 0 });

/** The board's top places, ranked the same way as on the web podium. */
export const podiumPlaces = (rows: ReadonlyArray<BoardRow>): ReadonlyArray<PodiumPlace> =>
  splitPodium(rankByScore(rows.map(scoredRow))).podium;

/** Every row with its competition rank: two players tied first are both 1, the next is 3. */
export const rankedRows = (rows: ReadonlyArray<BoardRow>): ReadonlyArray<RankedRow> =>
  rankByScore(rows.map(scoredRow));

const FIRST_PLACE = 1;

export const winnersOf = (ranked: ReadonlyArray<RankedRow>): ReadonlyArray<RankedRow> =>
  ranked.filter((row) => row.rank === FIRST_PLACE);

const AND: Localized = { en: "&", ru: "и" };

/** "Ana", "Ana & Chloé", "Ana, Ben & Chloé". */
export const joinNames = (names: ReadonlyArray<string>, locale: UiLocale): string => {
  const last = names.at(-1);
  if (last === undefined) {
    return "";
  }
  const rest = names.slice(0, -1);
  return rest.length === 0 ? last : `${rest.join(", ")} ${AND[locale]} ${last}`;
};

const FINAL_STANDINGS: Localized = { en: "Final standings", ru: "Итоги" };

const winVerb = (locale: UiLocale, winners: number): string => {
  if (locale === "ru") {
    return winners === 1 ? "побеждает" : "побеждают";
  }
  return winners === 1 ? "wins" : "win";
};

/** The final headline names everyone tied for first. */
export const winnerHeadline = (ranked: ReadonlyArray<RankedRow>, locale: UiLocale): string => {
  const names = winnersOf(ranked).map((row) => row.name);
  if (names.length === 0) {
    return FINAL_STANDINGS[locale];
  }
  return `${joinNames(names, locale)} ${winVerb(locale, names.length)}`;
};

const POINT_FORMS = {
  en: { one: "point", other: "points" },
  ru: { one: "очко", few: "очка", many: "очков", other: "очка" },
} as const;

export const pointsLabel = (points: number, locale: UiLocale): string =>
  `${totalPoints(points)} ${pluralOf(locale, points, POINT_FORMS[locale])}`;

const TIED_AT: Localized = { en: "Tied at", ru: "Поровну:" };
const WITH: Localized = { en: "With", ru: "Набрано" };

export const winnerDetail = (ranked: ReadonlyArray<RankedRow>, locale: UiLocale): string => {
  const winners = winnersOf(ranked);
  const points = pointsLabel(winners[0]?.score ?? 0, locale);
  const lead = winners.length > 1 ? TIED_AT[locale] : WITH[locale];
  return `${lead} ${points}`;
};
