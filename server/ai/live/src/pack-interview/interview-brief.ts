import { Option, Schema } from "effect";
import { Locale } from "@partyround/protocol-http";
import {
  BRIEF_TOPICS,
  BriefEntry,
  BriefTopic,
  BriefValue,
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
      // "length": how many items, as a number.
      count: Schema.optional(Schema.Number),
      // "language": the pack's language, "en" or "ru".
      language: Schema.optional(Schema.String),
    }),
  ),
  asking: Schema.optional(Schema.NullOr(Schema.String)),
  readyToWrite: Schema.Boolean,
});
export type BriefSpec = typeof BriefSpec.Type;
type RawEntry = BriefSpec["entries"][number];

// Room for a short phrase such as "Films and series since 2005"; longer answers are cut.
const WORDS_MAX_LENGTH = 80;
// A pack size the model may name; anything else reads as words or nothing.
const SIZE_MAX = 200;

const topicOf = Schema.decodeUnknownOption(BriefTopic);
const localeOf = Schema.decodeUnknownOption(Locale);

const normalize = (text: string) => text.trim().toLocaleLowerCase();

const wordsOf = (raw: RawEntry): Option.Option<BriefValue> => {
  const text = (raw.value ?? "").trim().slice(0, WORDS_MAX_LENGTH).trim();
  return text.length === 0 ? Option.none() : Option.some(BriefValue.cases.Words.make({ text }));
};

const sizeOf = (raw: RawEntry): Option.Option<BriefValue> => {
  const count = raw.count;
  const valid = count !== undefined && Number.isInteger(count) && count >= 1 && count <= SIZE_MAX;
  return valid ? Option.some(BriefValue.cases.Size.make({ count })) : Option.none();
};

const languageOf = (raw: RawEntry): Option.Option<BriefValue> =>
  localeOf(normalize(raw.language ?? "")).pipe(
    Option.map((language) => BriefValue.cases.Language.make({ language })),
  );

// The length and the language travel as data the screens put in words; anything else, and a
// length or language the model wrote only in words, stays in its words.
const valueOf = (topic: BriefTopic, raw: RawEntry): Option.Option<BriefValue> => {
  if (topic === "length") return sizeOf(raw).pipe(Option.orElse(() => wordsOf(raw)));
  if (topic === "language") return languageOf(raw).pipe(Option.orElse(() => wordsOf(raw)));
  return wordsOf(raw);
};

const entryFor = (topic: BriefTopic, raw: RawEntry | undefined): BriefEntry => {
  const open = BriefEntry.cases.Open.make({ topic });
  if (raw === undefined) return open;
  const status = normalize(raw.status);
  const value = valueOf(topic, raw);
  if (Option.isNone(value)) return open;
  if (status === "decided") return BriefEntry.cases.Decided.make({ topic, value: value.value });
  if (status === "assumed") return BriefEntry.cases.Assumed.make({ topic, value: value.value });
  return open;
};

// A game that fixes its pack's size decides the length itself, whatever the model wrote.
const fixedLength = (count: number): BriefEntry =>
  BriefEntry.cases.Decided.make({
    topic: "length",
    value: BriefValue.cases.Size.make({ count }),
  });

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
 * length and language as data, the asked topic only when it is still open, and a handed-over
 * plan always ready to write.
 */
export const briefOf = (
  spec: BriefSpec,
  withPlan: boolean,
  fixedCount?: number,
): InterviewBrief => {
  const entries = BRIEF_TOPICS.map((topic) =>
    topic === "length" && fixedCount !== undefined
      ? fixedLength(fixedCount)
      : entryFor(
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
