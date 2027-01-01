import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Schema, Stream } from "effect";
import { LanguageModel, type Prompt } from "effect/ai";
import { BoardPackContent } from "@partyround/game-board";
import { QuizPackContent } from "@partyround/game-quiz";
import { WhoAmIPackContent } from "@partyround/game-who-am-i";
import type { PackInterviewReply, PackInterviewTurn } from "@partyround/protocol-library";
import type { GameModeId } from "@partyround/schema";
import { textResponseParts } from "../model";
import { PackInterviewService, type RepeatGuard } from "./pack-interview";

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
  gameId: "quiz",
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

// A Who Am I plan; a pack needs two roles or more.
const rolesAnswer = (names: ReadonlyArray<string>) => ({
  message: "Here are your roles.",
  choices: [],
  plan: {
    title: "Heroes",
    language: "en",
    content: { theme: "Heroes", roles: names.map((name) => ({ name })) },
  },
});

// Every question marked special: more than a round allows.
const boardTheme = (round: number, theme: number, questions: number) => ({
  title: ` Theme ${round}.${theme} `,
  questions: Array.from({ length: questions }, (_, row) => ({
    question: ` Question ${round}.${theme}.${row}? `,
    answer: ` Answer ${row} `,
    special: row % 2 === 0 ? "gift" : "bid",
  })),
});

const FINAL_SPEC = { theme: "Space", question: "Which planet is largest?", answer: "Jupiter" };

const boardAnswerOf = (rounds: number, themes: number, questions: number, final: boolean) => ({
  message: "Here is your board.",
  choices: [],
  brief: {
    entries: [{ topic: "length", status: "decided", rounds: 2, themes: 5, questions: 5 }],
    readyToWrite: true,
  },
  plan: {
    title: "Pub night",
    language: "en",
    content: {
      rounds: Array.from({ length: rounds }, (_, round) => ({
        themes: Array.from({ length: themes }, (_, theme) =>
          boardTheme(round + 1, theme, questions),
        ),
      })),
      ...(final ? { final: FINAL_SPEC } : {}),
    },
  },
});

// Four rounds of seven themes of seven questions: more than any board holds.
const boardAnswer = boardAnswerOf(4, 7, 7, true);

// A one-question quiz plan, enough to see what happens to a single question.
const quizAnswer = (question: string, answer: string, options: ReadonlyArray<string>) => ({
  message: "Here is your quiz.",
  choices: [],
  plan: {
    title: "Capitals",
    language: "ru",
    content: {
      questions: [
        {
          question,
          controlType: "single-select",
          options,
          answers: [answer],
          difficulty: "easy",
        },
      ],
    },
  },
});

const INSIDE_OUT = "Какая страна является столицей Оттава?";
const REPAIRED = "Столицей какой страны является Оттава?";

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
      rolesAnswer(["Batman"]),
      rolesAnswer(["Batman", "Robin", "Alfred"]),
    );
    return Effect.gen(function* () {
      const reply = yield* send(turn({ gameId: "who-am-i" }));
      expect(reply._tag).toBe("Plan");
      expect(model.prompts).toHaveLength(2);
      expect(model.prompts[1]).toContain("broke these rules");
      expect(model.prompts[1]).toContain("roles");
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("fails with AiGenerationError when the repair is refused too", () => {
    const model = modelAnswering(rolesAnswer(["Batman"]));
    return Effect.gen(function* () {
      const error = yield* Effect.flip(send(turn({ gameId: "who-am-i" })));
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
    const model = modelAnswering(rolesAnswer(words("Hero", 4)));
    return Effect.gen(function* () {
      const reply = yield* send(turn({ gameId: "who-am-i", writeNow: true }));
      expect(model.prompts[0]).toContain("The host asked for the pack now");
      expect(reply._tag).toBe("Plan");
      expect(reply.brief).toMatchObject({ readyToWrite: true });
      expect(reply.brief.asking).toBeUndefined();
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("sends a broken question back once and keeps the repaired one", () => {
    const options = ["Канада", "США", "Мексика"];
    const model = modelAnswering(
      quizAnswer(INSIDE_OUT, "Канада", options),
      quizAnswer(REPAIRED, "Канада", options),
    );
    return Effect.gen(function* () {
      const reply = yield* send(turn({ gameId: "quiz", locale: "ru" }));
      expect(contentOf(reply, "quiz", QuizPackContent).questions[0]?.question).toBe(REPAIRED);
      expect(model.prompts).toHaveLength(2);
      expect(model.prompts[0]).toContain("does not contain its answer");
      expect(model.prompts[1]).toContain(`Question 1 ("${INSIDE_OUT}")`);
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("hands the host a plan whose question is still broken after the repair", () => {
    const model = modelAnswering(quizAnswer(INSIDE_OUT, "Канада", ["Канада", "США"]));
    return Effect.gen(function* () {
      const reply = yield* send(turn({ gameId: "quiz", locale: "ru" }));
      expect(contentOf(reply, "quiz", QuizPackContent).questions[0]?.question).toBe(INSIDE_OUT);
      expect(model.prompts).toHaveLength(2);
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("names a Board by its own name and asks for its shape as the length", () => {
    const model = modelAnswering({
      message: "Сколько тем и вопросов?",
      choices: [],
      brief: {
        entries: [{ topic: "length", status: "decided", rounds: 1, themes: 3, questions: 3 }],
        asking: "theme",
        readyToWrite: false,
      },
    });
    return Effect.gen(function* () {
      const reply = yield* send(turn({ gameId: "board", locale: "ru" }));
      const length = reply.brief.entries.find((entry) => entry.topic === "length");
      expect(length).toEqual({
        _tag: "Decided",
        topic: "length",
        value: { _tag: "BoardSize", rounds: 1, themes: 3, questions: 3, final: true },
      });
      expect(model.prompts[0]).toContain("«Табло»");
      expect(model.prompts[0]).toContain("never a quiz or «викторина»");
      expect(model.prompts[0]).toContain('"rounds", "themes" (a round), "questions" (a theme)');
      expect(model.prompts[0]).toContain("how long the game should be");
      expect(model.prompts[0]).not.toMatch(/a quiz on a board/i);
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("keeps a Board of 3 themes × 3 questions and shows its real size in the brief", () => {
    const model = modelAnswering(boardAnswerOf(1, 3, 3, false));
    return Effect.gen(function* () {
      const reply = yield* send(turn({ gameId: "board" }));
      const { set } = contentOf(reply, "board", BoardPackContent);
      expect(set.rounds).toHaveLength(1);
      expect(set.rounds[0].themes.map((theme) => theme.questions.length)).toEqual([3, 3, 3]);
      expect(set.final).toBeUndefined();
      // The model said 2 rounds of 5 × 5; the brief shows what the plan holds.
      const length = reply.brief.entries.find((entry) => entry.topic === "length");
      expect(length).toMatchObject({
        _tag: "Decided",
        value: { _tag: "BoardSize", rounds: 1, themes: 3, questions: 3, final: false },
      });
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("asks again for a Board titled as a quiz", () => {
    const quizTitled = {
      ...boardAnswer,
      plan: { ...boardAnswer.plan, title: "Викторина для друзей" },
    };
    const model = modelAnswering(quizTitled, boardAnswer);
    return Effect.gen(function* () {
      const reply = yield* send(turn({ gameId: "board", locale: "ru" }));
      expect(contentOf(reply, "board", BoardPackContent).set.title).toBe("Pub night");
      expect(model.prompts[1]).toContain('The title "Викторина для друзей" calls the board a');
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("hands over a Board trimmed to the largest board with a few specials", () => {
    const model = modelAnswering(boardAnswer);
    return Effect.gen(function* () {
      const reply = yield* send(turn({ gameId: "board" }));
      const { set } = contentOf(reply, "board", BoardPackContent);
      expect(set).toMatchObject({ id: "pub-night", title: "Pub night", locale: "en" });
      expect(set.rounds.map((round) => round.themes.length)).toEqual([6, 6, 6]);
      expect(set.rounds[0].themes[0]?.questions).toHaveLength(6);
      expect(set.rounds[0].themes[0]?.title).toBe("Theme 1.0");
      const specials = set.rounds[1].themes.flatMap((theme) =>
        theme.questions.filter((question) => question.special !== undefined),
      );
      expect(specials).toHaveLength(3);
      expect(model.prompts[0]).toContain("write exactly that");
    }).pipe(Effect.provide(model.layer));
  });
});

describe("PackInterviewService with a repeat guard", () => {
  const PLAYED = "Столицей какой страны является Оттава?";
  const FRESH = "Столицей какой страны является Канберра?";

  // Flags the question the group has played, whatever else the plan holds.
  const guard = (checked: Array<ReadonlyArray<string>>): RepeatGuard => ({
    avoid: { themes: ["Столицы"], answers: ["Канада"] },
    repeats: (questions) =>
      Effect.sync(() => {
        checked.push(questions.map((question) => question.question));
        return questions.flatMap((question, index) =>
          question.question === PLAYED
            ? [{ index, reason: "same-question" as const, repeats: PLAYED }]
            : [],
        );
      }),
  });

  const sendGuarded = (input: PackInterviewTurn, repeatGuard: RepeatGuard) =>
    PackInterviewService.use((service) => service.turn(input, repeatGuard));

  it.effect("names what to avoid and makes no second call when nothing repeats", () => {
    const model = modelAnswering(quizAnswer(FRESH, "Австралия", ["Австралия", "Австрия"]));
    const checked: Array<ReadonlyArray<string>> = [];
    return Effect.gen(function* () {
      const reply = yield* sendGuarded(turn({ locale: "ru" }), guard(checked));
      expect(contentOf(reply, "quiz", QuizPackContent).questions[0]?.question).toBe(FRESH);
      expect(model.prompts).toHaveLength(1);
      expect(model.prompts[0]).toContain("Канада");
      expect(checked).toEqual([[FRESH]]);
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("sends a repeated question back with the plan, to replace only that one", () => {
    const model = modelAnswering(
      quizAnswer(PLAYED, "Канада", ["Канада", "США"]),
      quizAnswer(FRESH, "Австралия", ["Австралия", "Австрия"]),
    );
    return Effect.gen(function* () {
      const reply = yield* sendGuarded(turn({ locale: "ru" }), guard([]));
      expect(contentOf(reply, "quiz", QuizPackContent).questions[0]?.question).toBe(FRESH);
      expect(model.prompts).toHaveLength(2);
      expect(model.prompts[1]).toContain("Replace ONLY them");
      expect(model.prompts[1]).toContain(`Your last plan:`);
      expect(model.prompts[1]).toContain(`"${PLAYED}"`);
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("hands over the last try even when it still repeats", () => {
    const model = modelAnswering(quizAnswer(PLAYED, "Канада", ["Канада", "США"]));
    return Effect.gen(function* () {
      const reply = yield* sendGuarded(turn({ locale: "ru" }), guard([]));
      expect(contentOf(reply, "quiz", QuizPackContent).questions[0]?.question).toBe(PLAYED);
      expect(model.prompts).toHaveLength(2);
    }).pipe(Effect.provide(model.layer));
  });
});
