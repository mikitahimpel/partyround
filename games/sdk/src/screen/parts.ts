import { Data } from "effect";
import type { ImageRef } from "@partyround/schema";
import type { PropName } from "./prop-name";

/** How large a heading's prop stands: a hero beside a big title, or a card beside a question. */
export type PropSize = "hero" | "large" | "compact" | "small";

/** "3/10" printed on the prop's face, like the number on a quiz card. */
export interface Counter {
  readonly current: number;
  readonly total: number;
}

export interface HeadingProp {
  readonly name: PropName;
  readonly size: PropSize;
  readonly counter?: Counter | undefined;
}

/** What stands on the right of a heading: the room's timer or a picture. */
export type HeadingAside = Data.TaggedEnum<{
  Timer: { readonly endsAt: number; readonly size: "large" | "medium" };
  Picture: { readonly image: ImageRef; readonly size: "large" | "medium" };
}>;
export const HeadingAside = Data.taggedEnum<HeadingAside>();

export type TitleScale = "hero" | "headline" | "title";

/** The top of a `Play` screen. A title given `lines` shrinks to fit them. */
export interface Heading {
  readonly prop?: HeadingProp | undefined;
  readonly title: string;
  readonly scale: TitleScale;
  readonly lines?: number | undefined;
  readonly detail?: string | undefined;
  readonly aside: ReadonlyArray<HeadingAside>;
}

/** `chosen` stands out once an answer is known; `faded` is every other answer then. */
export type ChoiceState = "open" | "chosen" | "faded";

/** An answer. `tone` is its position's colour, `key` the letter it is read out by. */
export interface Choice {
  readonly id: string;
  readonly label: string;
  readonly tone: number;
  readonly key?: string | undefined;
  readonly picture?: ImageRef | undefined;
  readonly state: ChoiceState;
}

/** A card dealt into a row; `value` is undefined while it lies face down. */
export interface DealCard {
  readonly caption: string;
  readonly badge: string;
  readonly value: string | undefined;
}

/**
 * A player and a line about them. As a card the line is a secret, shown as "?" while
 * undefined, and `highlight` rings their turn; as a pill it is a note, lit when done.
 */
export interface Person {
  readonly playerId: string;
  readonly text: string | undefined;
  readonly picture?: ImageRef | undefined;
  readonly highlight: boolean;
}

/** A player's token, lit once they have acted this moment. */
export interface PlayerToken {
  readonly playerId: string;
  readonly lit: boolean;
}

export interface Award {
  readonly playerId: string;
  readonly points: number;
}

/** A numbered line in a summary: a question and how many got it right. */
/** Whether a result's note tells of a right or a wrong answer; it colours the note. */
export type ResultTone = "right" | "wrong";

export interface ResultRow {
  readonly number: number;
  readonly text: string;
  readonly note: string;
  /** A note without a tone reads as right, like a quiz's correct answer. */
  readonly tone?: ResultTone;
}

/** An unnumbered line over a summary's rows: what they answer, and its answer. */
export interface ResultLead {
  readonly text: string;
  readonly note: string;
}

/** `picked` is the cell in play; `played` cells are spent and shown empty. */
export type GridCellState = "open" | "picked" | "played";

export interface GridCell {
  readonly label: string;
  readonly state: GridCellState;
}

/** A column of a grid: a heading over cells read top to bottom, like a theme over its values. */
export interface GridColumn {
  readonly title: string;
  readonly cells: ReadonlyArray<GridCell>;
}
