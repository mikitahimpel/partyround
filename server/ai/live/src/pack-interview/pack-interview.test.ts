import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Schema, Stream } from "effect";
import { LanguageModel, type Prompt } from "effect/ai";
import { QuizPackContent } from "@partyround/game-quiz";
import { SignalPackContent } from "@partyround/game-signal";
import { WhoAmIPackContent } from "@partyround/game-who-am-i";
import type { PackInterviewReply, PackInterviewTurn } from "@partyround/protocol-library";
import type { GameModeId } from "@partyround/schema";
import { textResponseParts } from "../model";
import { PackInterviewService } from "./pack-interview";

const words = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${prefix}${index}`);

const promptText = (prompt: Prompt.Prompt) =>
  prompt.content
    .flatMap((message) =>
      typeof message.content === "string"
        ? [message.content]
        : message.content.flatMap((part) => (part.type === "text" ? [part.text] : [])),
    )
    .join("\n");

// Answers each call with the next canned turn and keeps the prompts it was sent.
const modelAnswering = (...answers: ReadonlyArray<unknown>) => {
  const prompts: Array<string> = [];
  const model = Layer.effect(
    LanguageModel.LanguageModel,
    LanguageModel.make({
      generateText: (options) => {
        prompts.push(promptText(options.prompt));
        const answer = answers[Math.min(prompts.length, answers.length) - 1];
        return Effect.succeed(textResponseParts(JSON.stringify(answer)));
      },
      streamText: () => Stream.empty,
    }),
  );
  return { layer: PackInterviewService.layer.pipe(Layer.provide(model)), prompts };
};

const turn = (overrides: Partial<PackInterviewTurn> = {}): PackInterviewTurn => ({
  gameId: "signal",
  locale: "en",
  messages: [{ role: "user", text: "Kitchen things for my family" }],
  ...overrides,
});

const send = (input: PackInterviewTurn) =>
  Effect.gen(function* () {
    const service = yield* PackInterviewService;
    return yield* service.turn(input);
  });

// Each game's content decodes with its own schema; the wire union types `content` loosely.
const contentOf = <Content>(
  reply: PackInterviewReply,
  gameId: GameModeId,
  content: Schema.Codec<Content, unknown>,
) => {
  if (reply._tag !== "Plan" || reply.plan.gameId !== gameId) throw new Error(`No ${gameId} plan`);
  return Schema.decodeUnknownSync(content)(reply.plan.content);
};

const deckAnswer = (candidates: ReadonlyArray<string>, clues: ReadonlyArray<string>) => ({
  message: "Here is your deck.",
  choices: ["Make it harder"],
  plan: { title: "Kitchen", language: "en", content: { candidates, clues } },
});

describe("PackInterviewService", () => {
  it.effect("asks a question with tidy suggested answers", () => {
    const model = modelAnswering({
      message: " Who is playing? ",
      choices: ["Kids", " Kids ", "", "Adults", "Teens", "Grandparents", "Everyone"],
    });
    return Effect.gen(function* () {
      const reply = yield* send(turn({ messages: [] }));
      expect(reply).toEqual({
        _tag: "Reply",
        message: "Who is playing?",
        choices: ["Kids", "Adults", "Teens", "Grandparents"],
      });
      expect(model.prompts[0]).toContain("Greet them");
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("hands over a Signal deck that passes the game's rules", () => {
    const model = modelAnswering(
      deckAnswer(
        [...words("Pan", 8), "pan0", "A word far longer than the limit"],
        words("Hot", 20),
      ),
    );
    return Effect.gen(function* () {
      const reply = yield* send(turn());
      expect(reply).toMatchObject({ plan: { title: "Kitchen", language: "en" } });
      const { deck } = contentOf(reply, "signal", SignalPackContent);
      expect(deck).toMatchObject({ id: "kitchen", locale: "en" });
      expect(deck.candidates).toEqual(words("Pan", 8));
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("names quiz answers by option id and drops a broken question", () => {
    const model = modelAnswering({
      message: "Done.",
      choices: [],
      plan: {
        title: "Capitals",
        language: "en",
        content: {
          questions: [
            {
              question: "Capital of France?",
              controlType: "single-select",
              options: ["Paris", "Lyon"],
              answers: ["paris"],
              difficulty: "easy",
            },
            {
              question: "Capital of Spain?",
              controlType: "single-select",
              options: ["Madrid", "Seville"],
              answers: ["Barcelona"],
              difficulty: "easy",
            },
            {
              question: "Capital of Italy?",
              controlType: "text-input",
              options: ["ignored"],
              answers: ["Rome", "Roma"],
              difficulty: "medium",
            },
          ],
        },
      },
    });
    return Effect.gen(function* () {
      const reply = yield* send(turn({ gameId: "quiz" }));
      expect(contentOf(reply, "quiz", QuizPackContent).questions).toMatchObject([
        { id: "q1", correctAnswers: ["a"], options: [{ id: "a", label: "Paris" }, { id: "b" }] },
        { id: "q2", controlType: "text-input", options: [], correctAnswers: ["Rome", "Roma"] },
      ]);
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("sends the game's objections back to the model and keeps the repaired plan", () => {
    const model = modelAnswering(
      deckAnswer(words("Pan", 3), words("Hot", 20)),
      deckAnswer(words("Pan", 6), words("Hot", 20)),
    );
    return Effect.gen(function* () {
      const reply = yield* send(turn());
      expect(reply._tag).toBe("Plan");
      expect(model.prompts).toHaveLength(2);
      expect(model.prompts[1]).toContain("broke these rules");
      expect(model.prompts[1]).toContain("candidates");
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("fails with AiGenerationError when the repair is refused too", () => {
    const model = modelAnswering(deckAnswer(["Pan"], ["Hot"]));
    return Effect.gen(function* () {
      const error = yield* Effect.flip(send(turn()));
      expect(error._tag).toBe("AiGenerationError");
      expect(error.attempt).toBe(2);
      expect(model.prompts).toHaveLength(2);
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("revises the current plan and keeps the portraits of roles that stay", () => {
    const portrait = { imageId: "4f1c2b9e-8a3d-4c5e-9f7a-1b2c3d4e5f60", alt: "Batman" };
    const model = modelAnswering({
      message: "Swapped Robin for Joker.",
      choices: [],
      plan: {
        title: "Heroes",
        language: "en",
        content: { theme: "Gotham", roles: [{ name: "Batman" }, { name: "Joker" }] },
      },
    });
    const plan = {
      gameId: "who-am-i" as const,
      title: "Heroes",
      language: "en" as const,
      content: { theme: "Gotham", roles: [{ name: "Batman", image: portrait }, { name: "Robin" }] },
    };
    return Effect.gen(function* () {
      const reply = yield* send(
        turn({
          gameId: "who-am-i",
          plan,
          messages: [{ role: "user", text: "Swap Robin for a villain" }],
        }),
      );
      expect(contentOf(reply, "who-am-i", WhoAmIPackContent).roles).toEqual([
        { name: "Batman", image: portrait },
        { name: "Joker" },
      ]);
      expect(model.prompts[0]).toContain('"Robin"');
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("asks for the plan once the host has answered enough questions", () => {
    const model = modelAnswering({ message: "One more?", choices: [] });
    const answers = words("Answer", 4).flatMap((text) => [
      { role: "assistant" as const, text: "Question?" },
      { role: "user" as const, text },
    ]);
    return Effect.gen(function* () {
      yield* send(turn({ messages: answers }));
      expect(model.prompts[0]).toContain("write the plan now");
    }).pipe(Effect.provide(model.layer));
  });
});
