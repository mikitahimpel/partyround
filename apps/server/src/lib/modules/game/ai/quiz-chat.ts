import { Context, Effect, Layer, Schema } from "effect";
import { LanguageModel } from "effect/ai";
import { QuizConfig, QuizQuestion } from "@partyround/schema";
import { AiGenerationError } from "../game-errors";

export type QuizChatRole = "user" | "assistant";

export const QuizChatMessage = Schema.Struct({
  role: Schema.Literals(["user", "assistant"]),
  content: Schema.String,
});
export type QuizChatMessage = typeof QuizChatMessage.Type;

export const QuizChatReplySpec = Schema.Struct({
  reply: Schema.String,
  questions: Schema.optional(Schema.Array(QuizQuestion)),
});
export type QuizChatReplySpec = typeof QuizChatReplySpec.Type;

export class QuizChatService extends Context.Service<
  QuizChatService,
  {
    readonly chat: (args: {
      messages: ReadonlyArray<QuizChatMessage>;
      currentQuestions?: ReadonlyArray<QuizQuestion>;
      config?: QuizConfig;
      locale?: string;
    }) => Effect.Effect<QuizChatReplySpec, AiGenerationError>;
  }
>()("QuizChatService") {}

const MAX_RETRIES = 2;

const SYSTEM_PROMPT = `You are a quiz designer collaborating with a host who is iterating on a question set for a live multiplayer trivia round. Respond conversationally — be concise, friendly, and concrete. When the host clearly asks for changes to the questions ("regenerate", "swap", "add a question about X", "make these harder", "remove the geography ones"), include the FULL updated question set as it should now stand under the "questions" field, not just a diff. When the host is only chatting, brainstorming, or asking a question, OMIT the "questions" field entirely and return only a short "reply". Always keep the host's stated theme, difficulty, and total count consistent with the latest config unless the host asks to change them.

Output a single JSON object: { "reply": "<short message>", "questions": <optional QuizQuestion[]> }.
For each QuizQuestion: unique id (UUID-style string), question string, controlType ("single-select" | "multi-select" | "text-input"), options (array of {id,label}), correctAnswers (array of option ids, or text for text-input), difficulty ("easy" | "medium" | "hard"), optional explanation, optional points (easy=5, medium=10, hard=15). Multi-select needs 2+ correct answers. Use text-input sparingly.`;

const renderConfig = (config?: QuizConfig): string => {
  if (!config) return "(no config yet)";
  const parts = [
    `theme=${config.primaryTheme || "?"}`,
    config.secondaryTheme ? `secondary=${config.secondaryTheme}` : null,
    `category=${config.category}`,
    `difficulty=${config.difficulty}`,
    `count=${config.questionCount}`,
    `teamMode=${config.teamMode}`,
  ].filter(Boolean);
  return parts.join(", ");
};

const renderQuestions = (questions?: ReadonlyArray<QuizQuestion>): string => {
  if (!questions || questions.length === 0) return "(no questions yet)";
  return questions
    .map((q, i) => {
      const correct = q.correctAnswers.join(" / ");
      return `${i + 1}. [${q.difficulty}] ${q.question} -> ${correct}`;
    })
    .join("\n");
};

const buildPrompt = (args: {
  messages: ReadonlyArray<QuizChatMessage>;
  currentQuestions?: ReadonlyArray<QuizQuestion>;
  config?: QuizConfig;
  locale?: string;
}): string => {
  const transcript = args.messages
    .map((m) => `${m.role === "user" ? "Host" : "You"}: ${m.content}`)
    .join("\n");
  const lang = args.locale === "ru" ? "Russian" : "English";

  return [
    SYSTEM_PROMPT,
    "",
    `Reply language: ${lang}. All quiz text must also be in ${lang}.`,
    "",
    `Current config: ${renderConfig(args.config)}`,
    "",
    "Current questions:",
    renderQuestions(args.currentQuestions),
    "",
    "Conversation so far:",
    transcript,
    "",
    "Respond now with a single JSON object as described above.",
  ].join("\n");
};

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const mapAttemptError = (attempt: number) => (error: unknown) =>
  new AiGenerationError({ message: errorMessage(error), attempt });

export const makeQuizChatLayer = () =>
  Layer.effect(
    QuizChatService,
    Effect.gen(function* () {
      const languageModel = yield* LanguageModel.LanguageModel;

      return {
        chat: (args) => {
          const prompt = buildPrompt(args);

          const attempt = (n: number): Effect.Effect<QuizChatReplySpec, AiGenerationError> =>
            Effect.gen(function* () {
              const response = yield* languageModel
                .generateObject({
                  prompt,
                  schema: QuizChatReplySpec,
                  objectName: "quizChatReply",
                })
                .pipe(Effect.mapError(mapAttemptError(n)));
              return response.value;
            }).pipe(
              Effect.catch((error) => {
                if (n >= MAX_RETRIES) return Effect.fail(error);
                return attempt(n + 1);
              }),
            );

          return attempt(1);
        },
      };
    }),
  );

export { SYSTEM_PROMPT };
