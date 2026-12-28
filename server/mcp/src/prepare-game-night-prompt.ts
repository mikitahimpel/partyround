import { Effect, Schema } from "effect";
import { McpServer } from "effect/ai";

const DEFAULT_NIGHTS = "1";
const DEFAULT_LANGUAGE = "the audience's language";
const DEFAULT_TONE = "friendly and inclusive";
const ALL_GAMES = "any games that fit the group";

const Parameters = {
  audience: Schema.String.annotate({
    description: "Who is playing: group size, ages, context (e.g. 'a 25-person design team')",
  }),
  nights: Schema.optional(Schema.String).annotate({ description: "How many game nights" }),
  games: Schema.optional(Schema.String).annotate({
    description: "Game ids or names to use, comma-separated; all games when empty",
  }),
  language: Schema.optional(Schema.String).annotate({ description: "Language of the content" }),
  tone: Schema.optional(Schema.String).annotate({ description: "Tone, e.g. 'nerdy', 'cosy'" }),
};

type PromptInput = Schema.Struct.Type<typeof Parameters>;

const instructions = (input: PromptInput) => `Prepare ${input.nights ?? DEFAULT_NIGHTS} PartyRound \
game night(s) for ${input.audience}.

Games: ${input.games ?? ALL_GAMES}. Language: ${input.language ?? DEFAULT_LANGUAGE}. \
Tone: ${input.tone ?? DEFAULT_TONE}.

Work through the PartyRound tools:
1. Call list_games. Read each chosen game's rules and authoring guide, and its pack content \
JSON Schema, before writing anything for it.
2. Check list_packs for packs you can reuse; otherwise write new content and save it with \
create_pack (or inline as newPack rounds of create_game_night), one pack per game per night. \
Keep within every limit the schema states. If a call \
returns a validation error, fix the named field and call it again.
3. Assemble each night with create_game_night: a title, the date if one was given, short host \
notes, and its rounds in playing order.
4. Finish with a short summary: each night with its rounds and the links the tools returned. \
Only call start_game_night when the user asks to start playing.`;

export const PrepareGameNightPrompt = McpServer.prompt({
  name: "prepare_game_night",
  title: "Prepare game nights",
  description:
    "Plans one or more PartyRound game nights for an audience: writes content packs per game " +
    "and assembles them into game nights.",
  parameters: Parameters,
  content: (input) => Effect.succeed(instructions(input)),
});
