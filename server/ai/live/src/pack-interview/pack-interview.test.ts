import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Schema, Stream } from "effect";
import { LanguageModel, type Prompt } from "effect/ai";
import { BoardPackContent } from "@partyround/game-board";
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

// The brief a model writes when it has learned nothing yet.
const blankBrief = { entries: [], asking: null, readyToWrite: false };

// Answers each call with the next canned turn and keeps the prompts it was sent. A turn without
// a brief gets a blank one, so each test spells out only what it checks.
const modelAnswering = (...answers: ReadonlyArray<object>) => {
  const prompts: Array<string> = [];
  const model = Layer.effect(
    LanguageModel.LanguageModel,
    LanguageModel.make({
      generateText: (options) => {
        prompts.push(promptText(options.prompt));
        const answer = answers[Math.min(prompts.length, answers.length) - 1];
        return Effect.succeed(textResponseParts(JSON.stringify({ brief: blankBrief, ...answer })));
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

// Six themes of six questions, every one marked special: more than a board holds.
const boardTheme = (round: number, theme: number) => ({
  title: ` Theme ${round}.${theme} `,
  questions: Array.from({ length: 6 }, (_, row) => ({
    question: ` Question ${round}.${theme}.${row}? `,
    answer: ` Answer ${row} `,
    special: row % 2 === 0 ? "gift" : "bid",
  })),
});

const boardAnswer = {
  message: "Here is your board.",
  choices: [],
  plan: {
    title: "Pub night",
    language: "en",
    content: {
      rounds: [1, 2, 3].map((round) => ({
        themes: Array.from({ length: 6 }, (_, theme) => boardTheme(round, theme)),
      })),
      final: { theme: "Space", question: "Which planet is largest?", answer: "Jupiter" },
    },
  },
};

describe("PackInterviewService", () => {
  it.effect("asks a question with tidy suggested answers", () => {
    const model = modelAnswering({
      message: " Who is playing? ",
      choices: ["Kids", " Kids ", "", "Adults", "Teens", "Grandparents", "Everyone"],
    });
    return Effect.gen(function* () {
      const reply = yield* send(turn({ messages: [] }));
      expect(reply).toMatchObject({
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

  it.effect("tidies the brief: every topic once, in order, asking only what is open", () => {
    const model = modelAnswering({
      message: "How hard should it be?",
      choices: ["Easy", "Hard"],
      brief: {
        entries: [
          { topic: "Theme", status: "decided", value: " Films and series since 2005 " },
          { topic: "players", status: "decided", value: "Close friends, adults" },
          { topic: "mood", status: "decided", value: "Cosy" },
          { topic: "length", status: "assumed", count: 12, value: "12 questions" },
          { topic: "language", status: "decided", language: "EN", value: "English" },
          { topic: "difficulty", status: "open" },
        ],
        asking: "difficulty",
        readyToWrite: false,
      },
    });
    return Effect.gen(function* () {
      const reply = yield* send(turn({ gameId: "quiz" }));
      expect(reply.brief).toEqual({
        entries: [
          {
            _tag: "Decided",
            topic: "players",
            value: { _tag: "Words", text: "Close friends, adults" },
          },
          {
            _tag: "Decided",
            topic: "theme",
            value: { _tag: "Words", text: "Films and series since 2005" },
          },
          { _tag: "Decided", topic: "language", value: { _tag: "Language", language: "en" } },
          { _tag: "Open", topic: "difficulty" },
          { _tag: "Assumed", topic: "length", value: { _tag: "Size", count: 12 } },
        ],
        asking: "difficulty",
        readyToWrite: false,
      });
      expect(model.prompts[0]).toContain('The brief ("brief")');
    }).pipe(Effect.provide(model.layer));
  });

  it.effect(
    "keeps a length or language the model gave only in words, and drops a bad count",
    () => {
      const model = modelAnswering({
        message: "Anything else?",
        choices: [],
        brief: {
          entries: [
            { topic: "length", status: "assumed", count: 2.5 },
            { topic: "language", status: "decided", language: "German", value: "Немецкий" },
          ],
          asking: null,
          readyToWrite: false,
        },
      });
      return Effect.gen(function* () {
        const reply = yield* send(turn({ gameId: "quiz" }));
        expect(reply.brief.entries[2]).toEqual({
          _tag: "Decided",
          topic: "language",
          value: { _tag: "Words", text: "Немецкий" },
        });
        expect(reply.brief.entries[4]).toEqual({ _tag: "Open", topic: "length" });
      }).pipe(Effect.provide(model.layer));
    },
  );

  it.effect("asks for the host's language in every reply and every brief value", () => {
    const model = modelAnswering({ message: "Кто играет?", choices: [] });
    return Effect.gen(function* () {
      yield* send(turn({ gameId: "quiz", locale: "ru" }));
      expect(model.prompts[0]).toContain('Write "message" and "choices" in Russian');
      expect(model.prompts[0]).toContain("at most five words, in Russian");
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("drops an asked topic the host already answered, and cuts long values", () => {
    const model = modelAnswering({
      message: "Anything else?",
      choices: [],
      brief: {
        entries: [{ topic: "theme", status: "decided", value: "x".repeat(200) }],
        asking: "theme",
        readyToWrite: true,
      },
    });
    return Effect.gen(function* () {
      const reply = yield* send(turn({ gameId: "quiz" }));
      expect(reply.brief.asking).toBeUndefined();
      expect(reply.brief.readyToWrite).toBe(true);
      expect(reply.brief.entries[1]).toMatchObject({
        topic: "theme",
        value: { _tag: "Words", text: "x".repeat(80) },
      });
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("writes the pack early when the host asks for it, and a plan is ready", () => {
    const model = modelAnswering(deckAnswer(words("Pan", 8), words("Hot", 20)));
    return Effect.gen(function* () {
      const reply = yield* send(turn({ writeNow: true }));
      expect(model.prompts[0]).toContain("The host asked for the pack now");
      expect(reply._tag).toBe("Plan");
      expect(reply.brief).toMatchObject({ readyToWrite: true });
      expect(reply.brief.asking).toBeUndefined();
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("hands over a Board trimmed to two rounds of five by five with a few specials", () => {
    const model = modelAnswering(boardAnswer);
    return Effect.gen(function* () {
      const reply = yield* send(turn({ gameId: "board" }));
      const { set } = contentOf(reply, "board", BoardPackContent);
      expect(set).toMatchObject({ id: "pub-night", title: "Pub night", locale: "en" });
      expect(set.rounds.map((round) => round.themes.length)).toEqual([5, 5]);
      expect(set.rounds[0].themes[0]?.questions).toHaveLength(5);
      expect(set.rounds[0].themes[0]?.title).toBe("Theme 1.0");
      const specials = set.rounds[1].themes.flatMap((theme) =>
        theme.questions.filter((question) => question.special !== undefined),
      );
      expect(specials).toHaveLength(3);
      expect(model.prompts[0]).toContain("exactly 5 questions");
    }).pipe(Effect.provide(model.layer));
  });
});
