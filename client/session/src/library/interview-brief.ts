import { Schema } from "effect";
import {
  BRIEF_TOPICS,
  BriefTopic,
  briefTopicsFor,
  BriefValue,
  type BriefEntry,
} from "@partyround/protocol-library";
import type { GameModeId } from "@partyround/schema";
import type { InterviewState } from "./pack-interview";

/** One line of "Your pack so far": settled by the host, assumed, asked right now, or open. */
export const BriefRow = Schema.TaggedUnion({
  Decided: { topic: BriefTopic, value: BriefValue },
  Assumed: { topic: BriefTopic, value: BriefValue },
  Asking: { topic: BriefTopic },
  Open: { topic: BriefTopic },
});
export type BriefRow = typeof BriefRow.Type;

export interface BriefView {
  // One row per topic the game asks about, in `BRIEF_TOPICS` order.
  readonly rows: ReadonlyArray<BriefRow>;
  // The values settled so far, decided or assumed, for the compact strip of chips.
  readonly settled: ReadonlyArray<BriefValue>;
  // The host's answers out of every topic: "3 of 5 answers".
  readonly answered: number;
  readonly total: number;
  readonly readyToWrite: boolean;
  // Asking for the pack early makes sense once the host has said something and no plan exists.
  readonly canWriteNow: boolean;
}

const { Decided, Assumed, Asking, Open } = BriefRow.cases;

const rowOf = (entry: BriefEntry | undefined, topic: BriefTopic, asking: boolean): BriefRow => {
  if (entry?._tag === "Decided") return Decided.make({ topic, value: entry.value });
  if (asking) return Asking.make({ topic });
  if (entry?._tag === "Assumed") return Assumed.make({ topic, value: entry.value });
  return Open.make({ topic });
};

const settledValue = (row: BriefRow) =>
  row._tag === "Decided" || row._tag === "Assumed" ? [row.value] : [];

const hostHasSpoken = (state: InterviewState) =>
  state.messages.some((message) => message.role === "user");

export const briefView = (
  state: InterviewState,
  topics: ReadonlyArray<BriefTopic> = BRIEF_TOPICS,
): BriefView => {
  const entries = state.brief?.entries ?? [];
  const rows = topics.map((topic) =>
    rowOf(
      entries.find((entry) => entry.topic === topic),
      topic,
      state.brief?.asking === topic,
    ),
  );
  return {
    rows,
    settled: rows.flatMap(settledValue),
    answered: rows.filter((row) => row._tag === "Decided").length,
    total: topics.length,
    readyToWrite: state.brief?.readyToWrite === true,
    canWriteNow: state.plan === undefined && hostHasSpoken(state),
  };
};
