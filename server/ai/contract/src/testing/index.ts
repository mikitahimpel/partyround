import { Effect, Layer, type Option } from "effect";
import type { ContentQuestion } from "@partyround/game-sdk";
import { PackInterviewReply } from "@partyround/protocol-library";
import { AiGateway, type AiOperations } from "../ai-gateway";
import {
  EMPTY_AVOID_LIST,
  QuestionIndex,
  type QuestionIndexShape,
  type QuestionScope,
  type QuestionSource,
} from "../question-index";

export const sampleQuestion = {
  id: "q1",
  question: "What is the capital of France?",
  controlType: "single-select" as const,
  options: [
    { id: "a", label: "Paris" },
    { id: "b", label: "London" },
  ],
  correctAnswers: ["a"],
  difficulty: "easy" as const,
  points: 10,
};

export const fakeAiOperations = (overrides: Partial<AiOperations> = {}): AiOperations => ({
  suggestRoles: () => Effect.succeed(["Albert Einstein"]),
  draftQuiz: () => Effect.succeed({ questions: [sampleQuestion] }),
  chat: () => Effect.succeed({ reply: "Done" }),
  interviewPack: () =>
    Effect.succeed(
      PackInterviewReply.cases.Reply.make({
        message: "Who is playing?",
        choices: ["Friends", "Family"],
        brief: { entries: [], asking: "players", readyToWrite: false },
      }),
    ),
  ...overrides,
});

export const fakeAiGateway = (operations: Option.Option<AiOperations>) =>
  Layer.succeed(AiGateway, { operations });

export type RecordedQuestions = {
  readonly scope: QuestionScope;
  readonly questions: ReadonlyArray<ContentQuestion>;
  readonly source: QuestionSource;
};

/**
 * A question index that finds no repeats and keeps what it is told in `recorded`, for the
 * features that feed the index; the real matching is tested in `@partyround/server-ai`.
 */
export const recordingQuestionIndex = (overrides: Partial<QuestionIndexShape> = {}) => {
  const recorded: Array<RecordedQuestions> = [];
  const layer = Layer.succeed(
    QuestionIndex,
    QuestionIndex.of({
      record: (scope, questions, source) =>
        Effect.sync(() => {
          recorded.push({ scope, questions, source });
        }),
      repeats: () => Effect.succeed([]),
      avoidList: () => Effect.succeed(EMPTY_AVOID_LIST),
      ...overrides,
    }),
  );
  return { layer, recorded };
};
