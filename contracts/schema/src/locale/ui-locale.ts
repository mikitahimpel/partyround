import { Schema } from "effect";

/**
 * The languages every PartyRound interface speaks. The web app's messages
 * (`platforms/web/app/messages/<locale>.json`) are the list; a web test checks this matches.
 */
export const UiLocale = Schema.Literals(["en", "ru"]);
export type UiLocale = typeof UiLocale.Type;

export const uiLocales: ReadonlyArray<UiLocale> = UiLocale.literals;

/** The language a screen falls back to when nothing better is known. */
export const BASE_LOCALE: UiLocale = "en";

/** One piece of interface text in every language. */
export type Localized<A = string> = Readonly<Record<UiLocale, A>>;

export const isUiLocale = Schema.is(UiLocale);

type PluralCategory = "one" | "few" | "many" | "other";

/** A word's forms by CLDR plural category; English uses `one` and `other`. */
export type PluralForms = Partial<Record<PluralCategory, string>> & {
  readonly other: string;
};

const DECIMAL = 10;
const HUNDRED = 100;

// The CLDR rules for whole numbers, written out: Hermes on tvOS has no Intl.PluralRules.
const russianCategory = (count: number): PluralCategory => {
  const lastDigit = count % DECIMAL;
  const lastTwo = count % HUNDRED;
  if (lastDigit === 1 && lastTwo !== 11) {
    return "one";
  }
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) {
    return "few";
  }
  return "many";
};

const englishCategory = (count: number): PluralCategory => (count === 1 ? "one" : "other");

const categoryOf: Localized<(count: number) => PluralCategory> = {
  en: englishCategory,
  ru: russianCategory,
};

/** The form of a word that goes with a whole `count`: "1 point", "2 очка", "5 очков". */
export const pluralOf = (locale: UiLocale, count: number, forms: PluralForms): string =>
  forms[categoryOf[locale](Math.abs(Math.trunc(count)))] ?? forms.other;
