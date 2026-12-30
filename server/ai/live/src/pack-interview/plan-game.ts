import type { Schema } from "effect";
import type { Locale } from "@partyround/protocol-http";
import type { BriefValue } from "@partyround/protocol-library";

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
  // How the brief's "length" entry is written, when the game measures a pack by more than a count.
  readonly lengthBrief?: string;
  // The plan's real length, when the game measures it by its shape: the brief then shows what was
  // written, whatever the model said.
  readonly lengthOf?: (content: Content) => BriefValue;
  // How to name the game to the host, when its kind could be mistaken for another game's.
  readonly naming?: string;
  // Mistakes a reader would spot in the model's answer, one line each; the model gets one try to
  // repair them before the plan goes to the host as it is.
  readonly problems: (spec: Spec, frame: PlanFrame) => ReadonlyArray<string>;
  readonly describe: (content: Content) => Spec;
  // `previous` is the plan being revised; pictures carry over to the items that stay.
  readonly assemble: (spec: Spec, frame: PlanFrame, previous: Content | undefined) => unknown;
}

export const foldText = (text: string) => text.trim().toLocaleLowerCase();
