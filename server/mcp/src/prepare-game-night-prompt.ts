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
  nights: Schema.optional(Schema.String).annotate({ description: "How many rooms to prepare" }),
  games: Schema.optional(Schema.String).annotate({
    description: "Game ids or names to use, comma-separated; all games when empty",
  }),
  language: Schema.optional(Schema.String).annotate({ description: "Language of the content" }),
  tone: Schema.optional(Schema.String).annotate({ description: "Tone, e.g. 'nerdy', 'cosy'" }),
};

type PromptInput = Schema.Struct.Type<typeof Parameters>;

const instructions = (input: PromptInput) => `Prepare ${input.nights ?? DEFAULT_NIGHTS} PartyRound \
room(s) for ${input.audience}, each with the games it will play queued in order.

Games: ${input.games ?? ALL_GAMES}. Language: ${input.language ?? DEFAULT_LANGUAGE}. \
Tone: ${input.tone ?? DEFAULT_TONE}.

Work through the PartyRound tools:
1. Call list_games. Read each chosen game's rules and authoring guide, and its pack content \
JSON Schema, before writing anything for it.
2. Check list_packs for packs you can reuse; otherwise write new content and save it with \
create_pack (or inline as newPack games of create_room), one pack per game per room. \
Keep within every limit the schema states. If a call \
returns a validation error, fix the named field and call it again.
3. Create each room with create_room: a name, its language and its games in playing order. \
Add, move or remove games later with queue_game, reorder_queue and remove_queued_game.
4. Finish with a short summary: each room with its queued games and the links the tools \
returned. Only call start_next when the user asks to start playing.`;

export const PrepareGameNightPrompt = McpServer.prompt({
  name: "prepare_game_night",
  title: "Prepare rooms",
  description:
    "Plans one or more PartyRound rooms for an audience: writes content packs per game and " +
    "creates rooms with those games queued.",
  parameters: Parameters,
  content: (input) => Effect.succeed(instructions(input)),
});
