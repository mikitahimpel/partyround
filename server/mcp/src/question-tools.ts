import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { QuestionIndex } from "@partyround/server-ai-contract";
import { LibraryToolFailure } from "./mcp-errors";
import { McpPrincipal } from "./mcp-principal";

// A board of three rounds of six themes of five questions and a final, with room to spare.
const MAX_CANDIDATES = 100;
const TEXT_MAX_LENGTH = 300;

const text = (description: string) =>
  Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(TEXT_MAX_LENGTH)).annotate({
    description,
  });

const Candidate = Schema.Struct({
  question: text("The question as players will read it"),
  answer: text("Its answer: the right option's label or the typed answer"),
  theme: Schema.optional(text("Its theme or category, if it has one")),
});

const Repeat = Schema.Struct({
  index: Schema.Int.annotate({ description: "The candidate's position in `questions`" }),
  reason: Schema.Literals(["same-question", "same-answer", "similar"]),
  repeats: Schema.String.annotate({ description: "The question it repeats" }),
});

const CheckResult = Schema.Struct({
  repeats: Schema.Array(Repeat),
  avoid: Schema.Struct({
    themes: Schema.Array(Schema.String),
    answers: Schema.Array(Schema.String),
  }).annotate({ description: "Recent themes and answers of the user's games and packs" }),
});

export const CheckQuestions = Tool.make("check_questions", {
  description:
    "Checks candidate questions against the ones the user's groups have already played or " +
    "keep in their packs, before you save a pack. Returns each candidate that repeats one " +
    "(same question, same specific answer, or nearly the same words) or an earlier candidate, " +
    "and the recent themes and answers to stay away from. Replace the repeats, then save.",
  parameters: Schema.Struct({
    questions: Schema.Array(Candidate).check(Schema.isBetweenLength(1, MAX_CANDIDATES)),
  }),
  success: CheckResult,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
})
  .annotate(Tool.Title, "Check questions for repeats")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Idempotent, true);

export const QuestionCheckToolkit = Toolkit.make(CheckQuestions);

export const QuestionCheckToolkitLive = QuestionCheckToolkit.toLayer(
  Effect.gen(function* () {
    const questionIndex = yield* QuestionIndex;

    return QuestionCheckToolkit.of({
      check_questions: ({ questions }) =>
        Effect.gen(function* () {
          const ownerId = yield* McpPrincipal.useSync((principal) => principal.userId);
          const scope = { ownerId };
          const repeats = yield* questionIndex.repeats(scope, questions);
          const avoid = yield* questionIndex.avoidList(scope);
          return { repeats, avoid };
        }),
    });
  }),
);
