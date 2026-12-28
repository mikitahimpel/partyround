import type { Schema } from "effect";
import type { Locale } from "@partyround/protocol-http";

// What the model writes for a plan around the game's own content.
export interface PlanFrame {
  readonly title: string;
  readonly language: Locale;
}

/**
 * One game's side of the interview: the simple shape the model writes, how a stored pack reads
 * back in that shape for revisions, and how the model's answer becomes the game's pack content.
 * The content is decoded with the game's own schema afterwards, so `assemble` only cleans up
 * (trims, drops repeats and broken items, numbers ids); it never decides what is valid.
 */
export interface PlanGame<Spec, Content> {
  readonly spec: Schema.Codec<Spec, any>;
  readonly content: Schema.Codec<Content, unknown>;
  // The fields of `content` for the prompt, and how big a pack to make.
  readonly fields: string;
  readonly size: string;
  readonly describe: (content: Content) => Spec;
  // `previous` is the plan being revised; pictures carry over to the items that stay.
  readonly assemble: (spec: Spec, frame: PlanFrame, previous: Content | undefined) => unknown;
}

export const foldText = (text: string) => text.trim().toLocaleLowerCase();
