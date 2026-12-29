import { Option, Schema } from "effect";
import {
  BRIEF_TOPICS,
  BriefEntry,
  BriefTopic,
  type InterviewBrief,
} from "@partyround/protocol-library";

// The brief as the model writes it. It is loose on purpose: a topic or status the model
// misspells is dropped here rather than failing the whole turn.
export const BriefSpec = Schema.Struct({
  entries: Schema.Array(
    Schema.Struct({
      topic: Schema.String,
      status: Schema.String,
      value: Schema.optional(Schema.String),
    }),
  ),
  asking: Schema.optional(Schema.NullOr(Schema.String)),
  readyToWrite: Schema.Boolean,
});
export type BriefSpec = typeof BriefSpec.Type;

// Room for a short phrase such as "Films and series since 2005"; longer answers are cut.
const VALUE_MAX_LENGTH = 80;

const topicOf = Schema.decodeUnknownOption(BriefTopic);

const normalize = (text: string) => text.trim().toLocaleLowerCase();

const valueOf = (value: string | undefined) =>
  (value ?? "").trim().slice(0, VALUE_MAX_LENGTH).trim();

type RawEntry = BriefSpec["entries"][number];

const entryFor = (topic: BriefTopic, raw: RawEntry | undefined): BriefEntry => {
  const value = valueOf(raw?.value);
  if (value.length === 0) return BriefEntry.cases.Open.make({ topic });
  const status = normalize(raw?.status ?? "");
  if (status === "decided") return BriefEntry.cases.Decided.make({ topic, value });
  if (status === "assumed") return BriefEntry.cases.Assumed.make({ topic, value });
  return BriefEntry.cases.Open.make({ topic });
};

const askedTopic = (
  asking: string | null | undefined,
  entries: ReadonlyArray<BriefEntry>,
): BriefTopic | undefined => {
  const topic = Option.getOrUndefined(topicOf(normalize(asking ?? "")));
  const entry = entries.find((candidate) => candidate.topic === topic);
  // A topic the host already answered is not being asked.
  return entry === undefined || entry._tag === "Decided" ? undefined : topic;
};

/**
 * The model's brief as the client may trust it: every topic once, in `BRIEF_TOPICS` order, the
 * asked topic only when it is still open, and a handed-over plan always ready to write.
 */
export const briefOf = (spec: BriefSpec, withPlan: boolean): InterviewBrief => {
  const entries = BRIEF_TOPICS.map((topic) =>
    entryFor(
      topic,
      spec.entries.find((raw) => normalize(raw.topic) === topic),
    ),
  );
  const asking = withPlan ? undefined : askedTopic(spec.asking, entries);
  return {
    entries,
    ...(asking === undefined ? {} : { asking }),
    readyToWrite: withPlan || spec.readyToWrite,
  };
};
