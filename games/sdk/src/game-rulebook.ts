/** The languages every rulebook is written in. */
export const RULEBOOK_LANGUAGES = ["en", "ru"] as const;
export type RulebookLanguage = (typeof RULEBOOK_LANGUAGES)[number];

/** A heading with its points: numbered steps when `ordered`, a bullet list otherwise. */
export interface RulebookSection {
  readonly heading: string;
  readonly items: ReadonlyArray<string>;
  readonly ordered?: boolean;
}

/**
 * How a game is played, in one language. The room shows `summary` and the four role lines
 * before the start, `rules` on request, and the pack editor shows `authoring`. Items may use
 * `**bold**` and nothing else.
 */
export interface GameGuide {
  readonly title: string;
  /** One or two sentences: what the players do and how they win. */
  readonly summary: string;
  /** What the room's host does, from setup to the end. */
  readonly host: string;
  /** What everyone else does on their phone. */
  readonly players: string;
  /** How points are scored, and how teams work if the game has them. */
  readonly scoring: string;
  /** What the shared screen (a TV or a laptop) shows. */
  readonly screen: string;
  /** The full rules, in reading order. */
  readonly rules: ReadonlyArray<RulebookSection>;
  /** Advice for whoever writes a pack: a person in the editor or Claude through MCP. */
  readonly authoring: RulebookSection;
}

export type GameGuides = { readonly [Language in RulebookLanguage]: GameGuide };

/**
 * A game's rulebook: the one source of its rules for the web app, the TV, the public pages and
 * AI assistants (MCP). `title`, `summary` and `rules` are the English guide, `rules` as markdown.
 */
export interface GameRulebook {
  /** How many play; a host who only presents (see the game's `host`) comes on top. */
  readonly players: { readonly min: number; readonly max: number };
  readonly guides: GameGuides;
  readonly title: string;
  readonly summary: string;
  readonly rules: string;
}

export interface RulebookInput {
  readonly players: { readonly min: number; readonly max: number };
  readonly guides: GameGuides;
}

const sectionMarkdown = (section: RulebookSection): string => {
  const bullet = (item: string, index: number) =>
    (section.ordered ? `${index + 1}. ` : "- ") + item;
  return [`## ${section.heading}`, "", ...section.items.map(bullet)].join("\n");
};

/** The guide as one markdown document, as AI assistants read it. */
export const guideMarkdown = (guide: GameGuide): string => {
  const roles: RulebookSection = {
    heading: "Who does what",
    items: [
      `**Host:** ${guide.host}`,
      `**Players:** ${guide.players}`,
      `**Scoring:** ${guide.scoring}`,
      `**Big screen:** ${guide.screen}`,
    ],
  };
  const sections = [roles, ...guide.rules, guide.authoring].map(sectionMarkdown);
  return [`# ${guide.title}`, "", guide.summary, "", sections.join("\n\n"), ""].join("\n");
};

export const defineRulebook = (input: RulebookInput): GameRulebook => ({
  ...input,
  title: input.guides.en.title,
  summary: input.guides.en.summary,
  rules: guideMarkdown(input.guides.en),
});

/** The guide in `language`, or the English one for a language the rulebooks do not cover. */
export const guideIn = (rulebook: GameRulebook, language: string): GameGuide =>
  language === "ru" ? rulebook.guides.ru : rulebook.guides.en;

export interface TextSpan {
  readonly text: string;
  readonly strong: boolean;
}

/** A guide text cut at its `**` marks, so a screen can draw the bold parts without markdown. */
export const textSpans = (text: string): ReadonlyArray<TextSpan> =>
  text
    .split("**")
    .map((part, index) => ({ text: part, strong: index % 2 === 1 }))
    .filter((span) => span.text.length > 0);

// A room seats at most this many players (`maxPlayers` in the room payload); games without a
// tighter limit of their own use it.
export const ROOM_MAX_PLAYERS = 20;
