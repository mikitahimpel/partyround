import type { Schema } from "effect";

export interface ContentSummary {
  readonly count: number;
  readonly unit: string;
}

// A game's prepared material: how a pack of it is validated, explained to authors (people and
// AI alike), and turned into the setup actions a room applies through the game's `transition`.
export interface GameContent<Id extends string, Content, Settings, Action> {
  readonly id: Id;
  readonly content: Schema.Codec<Content, unknown>;
  readonly settings: Schema.Codec<Settings, unknown>;
  readonly authoringGuide: string;
  readonly toConfigure: (content: Content, settings: Settings) => ReadonlyArray<Action>;
  readonly summarize: (content: Content) => ContentSummary;
}

// `any` is the existential here, as in `AnyGameDefinition`.
export type AnyGameContent = GameContent<string, any, any, any>;

export type PackContentOf<C> =
  C extends GameContent<any, infer Content, any, any> ? Content : never;

export const defineContent = <const Id extends string, Content, Settings, Action>(
  content: GameContent<Id, Content, Settings, Action>,
): GameContent<Id, Content, Settings, Action> => content;
