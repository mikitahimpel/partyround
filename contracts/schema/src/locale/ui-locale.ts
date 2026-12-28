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

/** A word's forms by `Intl.PluralRules` category; English uses `one` and `other`. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & {
  readonly other: string;
};

const pluralRules: Localized<Intl.PluralRules> = {
  en: new Intl.PluralRules("en"),
  ru: new Intl.PluralRules("ru"),
};

/** The form of a word that goes with `count`: "1 point", "2 очка", "5 очков". */
export const pluralOf = (locale: UiLocale, count: number, forms: PluralForms): string =>
  forms[pluralRules[locale].select(count)] ?? forms.other;
