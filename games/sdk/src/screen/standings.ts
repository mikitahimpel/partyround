import { Data } from "effect";

/** Who a standing is about: a seated player, or a team in its position's colour. */
export type Standee = Data.TaggedEnum<{
  Player: { readonly playerId: string };
  Team: { readonly teamId: string; readonly name: string; readonly tone: number };
}>;
export const Standee = Data.taggedEnum<Standee>();

export type StandingMark = "turn" | "done" | "none";

export interface StandingEntry {
  readonly standee: Standee;
  readonly points: number | null;
  readonly mark: StandingMark;
}

/** Points to rank by, progress for a game without points, or nothing yet. */
export type Standings = Data.TaggedEnum<{
  Scores: { readonly entries: ReadonlyArray<StandingEntry> };
  Progress: { readonly entries: ReadonlyArray<StandingEntry> };
  Empty: {};
}>;
export const Standings = Data.taggedEnum<Standings>();
