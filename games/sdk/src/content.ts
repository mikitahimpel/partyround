import type { Schema } from "effect";

export interface ContentSummary {
  readonly count: number;
  readonly unit: string;
}

/**
 * One question a pack asks, as text: what the AI generators check for repeats against the
 * questions a group has already played or keeps in its library.
 */
export interface ContentQuestion {
  readonly question: string;
  /** The answer a player is judged against: the right option's label or the typed answer. */
  readonly answer: string;
  readonly theme?: string | undefined;
}

// A game's prepared material: how a pack of it is validated, explained to authors (people and
// AI alike), and turned into the setup actions a room applies through the game's `transition`.
export interface GameContent<Id extends string, Content, Settings, Action> {
  readonly id: Id;
  readonly content: Schema.Codec<Content, unknown>;
  // The same content as authored by tools, where a picture may still be a `{ generate }` request.
  readonly input: Schema.Codec<unknown, unknown>;
  readonly settings: Schema.Codec<Settings, unknown>;
  readonly authoringGuide: string;
  readonly toConfigure: (content: Content, settings: Settings) => ReadonlyArray<Action>;
  readonly summarize: (content: Content) => ContentSummary;
  /** The questions the content asks; a game without questions (Who Am I) has none. */
  readonly questionsOf: (content: Content) => ReadonlyArray<ContentQuestion>;
}

// `any` is the existential here, as in `AnyGameDefinition`.
export type AnyGameContent = GameContent<string, any, any, any>;

export type PackContentOf<C> =
  C extends GameContent<any, infer Content, any, any> ? Content : never;

export const defineContent = <const Id extends string, Content, Settings, Action>(
  content: GameContent<Id, Content, Settings, Action>,
): GameContent<Id, Content, Settings, Action> => content;
