import { Data } from "effect";
import type {
  Award,
  BoardColumn,
  Choice,
  DealCard,
  Heading,
  Person,
  PlayerToken,
  ResultRow,
} from "./parts";
import type { PropName } from "./prop-name";
import type { Standings } from "./standings";

/** What fills a `Play` screen under its heading, top to bottom. */
export type Block = Data.TaggedEnum<{
  Choices: { readonly look: "cards" | "pills"; readonly items: ReadonlyArray<Choice> };
  Placard: { readonly text: string };
  Deal: { readonly cards: ReadonlyArray<DealCard> };
  People: { readonly look: "cards" | "pills"; readonly entries: ReadonlyArray<Person> };
  Board: { readonly columns: ReadonlyArray<BoardColumn> };
}>;
export const Block = Data.taggedEnum<Block>();

/** The row along the bottom of the frame. */
export type Footer = Data.TaggedEnum<{
  Tokens: { readonly tokens: ReadonlyArray<PlayerToken>; readonly note: string };
  Awards: { readonly awards: ReadonlyArray<Award>; readonly empty: string };
}>;
export const Footer = Data.taggedEnum<Footer>();

/** One big-screen moment of a game, as data every platform draws the same way. */
export type StageScreen = Data.TaggedEnum<{
  Moment: { readonly prop: PropName; readonly title: string; readonly detail: string };
  Play: {
    readonly heading: Heading;
    readonly body: ReadonlyArray<Block>;
    readonly footer: Footer | undefined;
  };
  Showcase: {
    readonly prop: PropName;
    readonly title: string;
    readonly detail: string;
    readonly people: ReadonlyArray<Person>;
    readonly footer: Footer | undefined;
  };
  Results: {
    readonly prop: PropName;
    readonly title: string;
    readonly rows: ReadonlyArray<ResultRow>;
    readonly standings: Standings;
  };
}>;
export const StageScreen = Data.taggedEnum<StageScreen>();
