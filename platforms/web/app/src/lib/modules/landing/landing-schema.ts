import { getLocale } from "$lib/paraglide/runtime";

const SITE_NAME = "PartyRound";

export type FaqEntry = {
  readonly question: string;
  readonly answer: string;
};

export type GamePageEntry = {
  readonly name: string;
  readonly path: string;
  readonly description: string;
};

export type SoftwareApplicationCopy = {
  readonly description: string;
  readonly subcategory: string;
  readonly operatingSystem: string;
  readonly browserRequirements: string;
  readonly features: ReadonlyArray<string>;
  readonly image: string;
};

function absoluteUrl(path: string, origin: string): string {
  return new URL(path, origin).toString();
}

export function webSiteSchema(origin: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    description,
    url: origin,
    inLanguage: getLocale(),
    publisher: { "@type": "Organization", name: SITE_NAME, url: origin },
  };
}

export function softwareApplicationSchema(origin: string, copy: SoftwareApplicationCopy) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    description: copy.description,
    applicationCategory: "GameApplication",
    applicationSubCategory: copy.subcategory,
    operatingSystem: copy.operatingSystem,
    url: origin,
    image: absoluteUrl(copy.image, origin),
    browserRequirements: copy.browserRequirements,
    isAccessibleForFree: true,
    inLanguage: getLocale(),
    featureList: copy.features,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
}

export function gameListSchema(origin: string, name: string, games: ReadonlyArray<GamePageEntry>) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    inLanguage: getLocale(),
    itemListElement: games.map((game, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: game.name,
      description: game.description,
      url: absoluteUrl(game.path, origin),
    })),
  };
}

export function webPageSchema(origin: string, path: string, name: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name,
    description,
    inLanguage: getLocale(),
    url: absoluteUrl(path, origin),
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: origin },
  };
}

export function faqPageSchema(items: ReadonlyArray<FaqEntry>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: getLocale(),
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
