import { Effect, Layer, type Option } from "effect";
import { builtInDeck } from "@partyround/game-signal";
import { PackInterviewReply } from "@partyround/protocol-library";
import { AiGateway, type AiOperations } from "../ai-gateway";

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
  generateSignalDeck: ({ locale }) => Effect.succeed({ ...builtInDeck(locale), id: "ai:test" }),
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
