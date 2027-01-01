import { Schema } from "effect";
import { contents, RoundSettingsBody } from "@partyround/games";
import { GameModeId, MAX_NIGHT_GAMES, MIN_NIGHT_GAMES } from "@partyround/schema";
import { boundedInt, boundedText, Locale } from "@partyround/protocol-http";

const ID_MAX = 64;
const TITLE_MAX = 80;
const NOTES_MAX = 2_000;
const TOPIC_MAX = 200;
// The largest pack any generator fills in one call: a quiz of 30 questions, a deck of 80 words.
const MIN_GENERATED_ITEMS = 3;
const MAX_GENERATED_ITEMS = 30;

export const PackId = boundedText(1, ID_MAX);
export const GameNightId = boundedText(1, ID_MAX);
export const LibraryTitle = boundedText(1, TITLE_MAX);

// `built-in` marks a pack a game ships with; an author's pack never claims it.
export const PackSource = Schema.Literals(["manual", "ai", "mcp", "built-in"]);
export type PackSource = typeof PackSource.Type;
export const AuthoredPackSource = PackSource.pick(["manual", "ai", "mcp"]);
export type AuthoredPackSource = typeof AuthoredPackSource.Type;

const contentOf = <Id extends GameModeId>(gameId: Id) => ({
  gameId: Schema.Literal(gameId),
  content: contents[gameId].content,
});

const settingsOf = <Id extends GameModeId>(gameId: Id) => ({
  gameId: Schema.Literal(gameId),
  packId: PackId,
  settings: Schema.optional(contents[gameId].settings),
});

const draftFields = { title: LibraryTitle, language: Locale };

const storedFields = {
  id: PackId,
  ownerId: Schema.String,
  source: PackSource,
  createdAt: Schema.Number,
  updatedAt: Schema.Number,
};

const draftFor = <Id extends GameModeId>(gameId: Id) =>
  Schema.Struct({ ...draftFields, ...contentOf(gameId) });

const createFor = <Id extends GameModeId>(gameId: Id) =>
  Schema.Struct({
    ...draftFields,
    ...contentOf(gameId),
    source: Schema.optional(AuthoredPackSource),
  });

const packFor = <Id extends GameModeId>(gameId: Id) =>
  Schema.Struct({ ...storedFields, ...draftFields, ...contentOf(gameId) });

const inputFor = <Id extends GameModeId>(gameId: Id) =>
  Schema.Struct({
    ...draftFields,
    gameId: Schema.Literal(gameId),
    content: contents[gameId].input,
  });

// A draft as tools write it: any picture may still be a `{ generate }` request, which the server
// draws and stores before the pack is checked as a `PackDraft`.
export const PackDraftInput = Schema.Union([
  inputFor("who-am-i"),
  inputFor("quiz"),
  inputFor("board"),
]);
export type PackDraftInput = typeof PackDraftInput.Type;

// What an author writes, and the JSON file a pack exports to and imports from: the game's own
// `PackContent` under `content`, picked by `gameId`.
export const PackDraft = Schema.Union([draftFor("who-am-i"), draftFor("quiz"), draftFor("board")]);
export type PackDraft = typeof PackDraft.Type;

export const CreatePackPayload = Schema.Union([
  createFor("who-am-i"),
  createFor("quiz"),
  createFor("board"),
]);
export type CreatePackPayload = typeof CreatePackPayload.Type;

export const Pack = Schema.Union([packFor("who-am-i"), packFor("quiz"), packFor("board")]);
export type Pack = typeof Pack.Type;

export const PackFilter = Schema.Struct({ gameId: Schema.optional(GameModeId) });

// Past any board's rounds, themes or questions; the game's own schema holds the real limits.
const BOARD_SHAPE_MAX = 12;

const boardShapeFields = {
  rounds: boundedInt(1, BOARD_SHAPE_MAX),
  themes: boundedInt(1, BOARD_SHAPE_MAX),
  questions: boundedInt(1, BOARD_SHAPE_MAX),
  final: Schema.Boolean,
};

/** A board's rounds, themes a round, questions a theme, and whether it ends on a final. */
export const BoardShape = Schema.Struct(boardShapeFields);
export type BoardShape = typeof BoardShape.Type;

export const GeneratePackPayload = Schema.Struct({
  gameId: GameModeId,
  topic: boundedText(1, TOPIC_MAX),
  language: Locale,
  size: Schema.optional(boundedInt(MIN_GENERATED_ITEMS, MAX_GENERATED_ITEMS)),
  // A board is measured by its shape: the editor sends the one it holds.
  board: Schema.optional(BoardShape),
});
export type GeneratePackPayload = typeof GeneratePackPayload.Type;

const generatedFor = <Id extends GameModeId>(gameId: Id) => Schema.Struct(contentOf(gameId));

export const GeneratedPack = Schema.Union([
  generatedFor("who-am-i"),
  generatedFor("quiz"),
  generatedFor("board"),
]);
export type GeneratedPack = typeof GeneratedPack.Type;

// A pack made in conversation: the client keeps the whole exchange and the current plan, and
// sends both with every turn, so the server holds no interview state.
const INTERVIEW_TEXT_MAX = 2_000;
// About a dozen interview questions and revisions each way; longer talks start afresh.
const INTERVIEW_MESSAGES_MAX = 40;
const INTERVIEW_CHOICES_MAX = 4;

export const InterviewRole = Schema.Literals(["user", "assistant"]);
export type InterviewRole = typeof InterviewRole.Type;

export const InterviewMessage = Schema.Struct({
  role: InterviewRole,
  text: boundedText(1, INTERVIEW_TEXT_MAX),
});
export type InterviewMessage = typeof InterviewMessage.Type;

export const PackInterviewTurn = Schema.Struct({
  gameId: GameModeId,
  // The language the host talks in; the pack's own language is one of the interview's answers.
  locale: Locale,
  messages: Schema.Array(InterviewMessage).check(Schema.isMaxLength(INTERVIEW_MESSAGES_MAX)),
  plan: Schema.optional(PackDraft),
  // The host asked for the pack now, before the interview is over.
  writeNow: Schema.optional(Schema.Boolean),
});
export type PackInterviewTurn = typeof PackInterviewTurn.Type;

// Every game's interview settles the same five things, in this order.
export const BriefTopic = Schema.Literals(["players", "theme", "language", "difficulty", "length"]);
export type BriefTopic = typeof BriefTopic.Type;
export const BRIEF_TOPICS = BriefTopic.literals;

const BRIEF_WORDS_MAX = 80;
// The largest pack a host may ask for in the interview, past any game's own limit.
const BRIEF_SIZE_MAX = 200;

/**
 * A settled answer as typed data, so each screen says it in its own language: the host's words
 * (written in the language the host talks in), the pack's language, or how many items it has
 * (the screen names them in the game's unit, "12 questions", "12 вопросов"), or a board's shape.
 */
export const BriefValue = Schema.TaggedUnion({
  Words: { text: boundedText(1, BRIEF_WORDS_MAX) },
  Language: { language: Locale },
  Size: { count: boundedInt(1, BRIEF_SIZE_MAX) },
  // A board's length is its shape: "2 rounds of 5 themes × 5 questions, with a final".
  BoardSize: boardShapeFields,
});
export type BriefValue = typeof BriefValue.Type;

// What the interview knows about one topic: the host's answer, the assistant's default that
// stands unless the host says otherwise, or nothing yet.
export const BriefEntry = Schema.TaggedUnion({
  Decided: { topic: BriefTopic, value: BriefValue },
  Assumed: { topic: BriefTopic, value: BriefValue },
  Open: { topic: BriefTopic },
});
export type BriefEntry = typeof BriefEntry.Type;

/** The pack as the interview has settled it so far: one entry per topic, in `BRIEF_TOPICS`. */
export const InterviewBrief = Schema.Struct({
  entries: Schema.Array(BriefEntry).check(Schema.isMaxLength(BRIEF_TOPICS.length)),
  // The topic the assistant's message asks about, if it asks about one.
  asking: Schema.optional(BriefTopic),
  // The assistant knows enough to write the pack.
  readyToWrite: Schema.Boolean,
});
export type InterviewBrief = typeof InterviewBrief.Type;

const replyFields = {
  message: Schema.String,
  choices: Schema.Array(Schema.String).check(Schema.isMaxLength(INTERVIEW_CHOICES_MAX)),
  brief: InterviewBrief,
};

// The assistant either talks (a question with suggested answers, or an answer to the host's
// question) or hands over a complete pack that already passes its game's rules.
export const PackInterviewReply = Schema.TaggedUnion({
  Reply: replyFields,
  Plan: { ...replyFields, plan: PackDraft },
});
export type PackInterviewReply = typeof PackInterviewReply.Type;

export const INTERVIEW_LIMITS = {
  textMax: INTERVIEW_TEXT_MAX,
  messagesMax: INTERVIEW_MESSAGES_MAX,
  choicesMax: INTERVIEW_CHOICES_MAX,
} as const;

export const GameGuide = Schema.Struct({ gameId: GameModeId, authoringGuide: Schema.String });
export type GameGuide = typeof GameGuide.Type;

const roundFor = <Id extends GameModeId>(gameId: Id) => Schema.Struct(settingsOf(gameId));

export const NightRound = Schema.Union([roundFor("who-am-i"), roundFor("quiz"), roundFor("board")]);
export type NightRound = typeof NightRound.Type;

const nightFields = {
  title: LibraryTitle,
  scheduledFor: Schema.optional(Schema.Number),
  notes: Schema.optional(boundedText(1, NOTES_MAX)),
  rounds: Schema.Array(NightRound).check(Schema.isBetweenLength(MIN_NIGHT_GAMES, MAX_NIGHT_GAMES)),
};

export const GameNightDraft = Schema.Struct(nightFields);
export type GameNightDraft = typeof GameNightDraft.Type;

export const GameNight = Schema.Struct({
  id: GameNightId,
  ownerId: Schema.String,
  ...nightFields,
  createdAt: Schema.Number,
  updatedAt: Schema.Number,
});
export type GameNight = typeof GameNight.Type;

export const StartedNight = Schema.Struct({ code: Schema.String });
export type StartedNight = typeof StartedNight.Type;

// `round` plays the pack with its game's round settings, such as a quiz as a topic grid.
export const LoadPackPayload = Schema.Struct({
  packId: PackId,
  round: Schema.optional(RoundSettingsBody),
});
export type LoadPackPayload = typeof LoadPackPayload.Type;

// The room's next game: any game, with a pack of that game waiting in its lobby or none.
export const StartSessionPayload = Schema.Struct({
  gameId: GameModeId,
  packId: Schema.optional(PackId),
  round: Schema.optional(RoundSettingsBody),
});
export type StartSessionPayload = typeof StartSessionPayload.Type;

const QUEUE_MAX = 50;

export const QueuedGameId = boundedText(1, 100);

// The queue's new order: the ids of its games, first to last.
export const ReorderQueuePayload = Schema.Struct({
  ids: Schema.Array(QueuedGameId).check(Schema.isMaxLength(QUEUE_MAX)),
});
export type ReorderQueuePayload = typeof ReorderQueuePayload.Type;
