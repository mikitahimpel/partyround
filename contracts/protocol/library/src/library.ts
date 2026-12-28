import { Schema } from "effect";
import { contents } from "@partyround/games";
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

export const PackSource = Schema.Literals(["manual", "ai", "mcp"]);
export type PackSource = typeof PackSource.Type;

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
  Schema.Struct({ ...draftFields, ...contentOf(gameId), source: Schema.optional(PackSource) });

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
  inputFor("signal"),
]);
export type PackDraftInput = typeof PackDraftInput.Type;

// What an author writes, and the JSON file a pack exports to and imports from: the game's own
// `PackContent` under `content`, picked by `gameId`.
export const PackDraft = Schema.Union([draftFor("who-am-i"), draftFor("quiz"), draftFor("signal")]);
export type PackDraft = typeof PackDraft.Type;

export const CreatePackPayload = Schema.Union([
  createFor("who-am-i"),
  createFor("quiz"),
  createFor("signal"),
]);
export type CreatePackPayload = typeof CreatePackPayload.Type;

export const Pack = Schema.Union([packFor("who-am-i"), packFor("quiz"), packFor("signal")]);
export type Pack = typeof Pack.Type;

export const PackFilter = Schema.Struct({ gameId: Schema.optional(GameModeId) });

export const GeneratePackPayload = Schema.Struct({
  gameId: GameModeId,
  topic: boundedText(1, TOPIC_MAX),
  language: Locale,
  size: Schema.optional(boundedInt(MIN_GENERATED_ITEMS, MAX_GENERATED_ITEMS)),
});
export type GeneratePackPayload = typeof GeneratePackPayload.Type;

const generatedFor = <Id extends GameModeId>(gameId: Id) => Schema.Struct(contentOf(gameId));

export const GeneratedPack = Schema.Union([
  generatedFor("who-am-i"),
  generatedFor("quiz"),
  generatedFor("signal"),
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
});
export type PackInterviewTurn = typeof PackInterviewTurn.Type;

// The assistant either talks (a question with suggested answers, or an answer to the host's
// question) or hands over a complete pack that already passes its game's rules.
export const PackInterviewReply = Schema.TaggedUnion({
  Reply: {
    message: Schema.String,
    choices: Schema.Array(Schema.String).check(Schema.isMaxLength(INTERVIEW_CHOICES_MAX)),
  },
  Plan: {
    message: Schema.String,
    choices: Schema.Array(Schema.String).check(Schema.isMaxLength(INTERVIEW_CHOICES_MAX)),
    plan: PackDraft,
  },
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

export const NightRound = Schema.Union([
  roundFor("who-am-i"),
  roundFor("quiz"),
  roundFor("signal"),
]);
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

export const LoadPackPayload = Schema.Struct({ packId: PackId });
export type LoadPackPayload = typeof LoadPackPayload.Type;
