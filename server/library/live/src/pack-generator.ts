import { Context, Effect, Layer, Match, Option, Result, Schema } from "effect";
import { PackQuestion } from "@partyround/game-quiz";
import { PackRole } from "@partyround/game-who-am-i";
import type {
  GeneratedPack,
  GeneratePackPayload,
  PackInterviewTurn,
} from "@partyround/protocol-library";
import type { QuizQuestion } from "@partyround/schema";
import { AiGateway, type AiOperations } from "@partyround/server-ai-contract";
import { AiQuota } from "@partyround/server-room-contract";
import { LibraryRejectedError } from "@partyround/server-library-contract";

const DEFAULT_QUESTIONS = 12;
const DEFAULT_ROLES = 20;
// The role suggester answers 5–10 names a call; three calls fill a party-sized pack.
const MAX_ROLE_CALLS = 3;
const LANGUAGE_NAMES = { en: "English", ru: "Russian" } as const;

const unavailable = new LibraryRejectedError({ message: "AI generation is not configured" });

const decodeQuestion = Schema.decodeUnknownResult(PackQuestion);
const decodeRole = Schema.decodeUnknownResult(PackRole);

// Generated material is kept only where it already meets the pack's rules; the author fixes or
// adds the rest in the editor.
const usableQuestions = (questions: ReadonlyArray<QuizQuestion>) =>
  questions.flatMap(({ position: _position, round: _round, ...question }, index) => {
    const decoded = decodeQuestion({ ...question, id: `q${index + 1}` });
    return Result.isSuccess(decoded) ? [decoded.success] : [];
  });

const distinctRoles = (names: ReadonlyArray<string>) => {
  const seen = new Set<string>();
  return names.flatMap((name) => {
    const decoded = decodeRole({ name });
    if (Result.isFailure(decoded)) return [];
    const key = decoded.success.name.toLowerCase();
    if (seen.has(key)) return [];
    seen.add(key);
    return [decoded.success];
  });
};

const nothingUsable = new LibraryRejectedError({
  message: "The generator returned nothing usable; try another topic",
});

const wrongGamePlan = new LibraryRejectedError({
  message: "The plan belongs to another game",
});

export class PackGenerator extends Context.Service<PackGenerator>()("PackGenerator", {
  make: Effect.gen(function* () {
    const gateway = yield* AiGateway;
    const quota = yield* AiQuota;

    const quiz = Effect.fn("PackGenerator.quiz")(function* (
      operations: AiOperations,
      userId: string,
      payload: GeneratePackPayload,
    ) {
      yield* quota.consume(userId, "generate-quiz");
      const config = {
        primaryTheme: payload.topic,
        category: "general",
        difficulty: "mixed",
        teamMode: "ffa",
        questionCount: payload.size ?? DEFAULT_QUESTIONS,
      } as const;
      const draft = yield* operations.draftQuiz({ userId, config, locale: payload.language });
      const questions = usableQuestions(draft.questions);
      if (questions.length === 0) return yield* nothingUsable;
      return { gameId: "quiz", content: { questions } } satisfies GeneratedPack;
    });

    const roles = Effect.fn("PackGenerator.roles")(function* (
      operations: AiOperations,
      userId: string,
      payload: GeneratePackPayload,
    ) {
      const wanted = payload.size ?? DEFAULT_ROLES;
      const theme = `${payload.topic} (names in ${LANGUAGE_NAMES[payload.language]})`;
      let names: ReadonlyArray<string> = [];
      for (let call = 0; call < MAX_ROLE_CALLS && distinctRoles(names).length < wanted; call++) {
        yield* quota.consume(userId, "suggest-roles");
        names = [...names, ...(yield* operations.suggestRoles(theme))];
      }
      const list = distinctRoles(names).slice(0, wanted);
      if (list.length < 2) return yield* nothingUsable;
      return {
        gameId: "who-am-i",
        content: { theme: payload.topic, roles: list },
      } satisfies GeneratedPack;
    });

    const deck = Effect.fn("PackGenerator.deck")(function* (
      operations: AiOperations,
      userId: string,
      payload: GeneratePackPayload,
    ) {
      yield* quota.consume(userId, "signal-deck");
      const generated = yield* operations.generateSignalDeck({
        theme: payload.topic,
        locale: payload.language,
      });
      return { gameId: "signal", content: { deck: generated } } satisfies GeneratedPack;
    });

    // A board is too big for one generator call to fill reliably, so it is drawn up the way the
    // interview draws one: a single turn that asks for the whole plan at once.
    const board = Effect.fn("PackGenerator.board")(function* (
      operations: AiOperations,
      userId: string,
      payload: GeneratePackPayload,
    ) {
      yield* quota.consume(userId, "pack-interview");
      const language = LANGUAGE_NAMES[payload.language];
      const request = `Make a board about ${payload.topic}, written in ${language}.`;
      const reply = yield* operations.interviewPack({
        gameId: "board",
        locale: payload.language,
        messages: [{ role: "user", text: request }],
        writeNow: true,
      });
      if (reply._tag !== "Plan" || reply.plan.gameId !== "board") return yield* nothingUsable;
      return { gameId: "board", content: reply.plan.content } satisfies GeneratedPack;
    });

    const available = Option.match(gateway.operations, {
      onNone: () => Effect.fail(unavailable),
      onSome: Effect.succeed,
    });

    const generate = Effect.fn("PackGenerator.generate")(function* (
      userId: string,
      payload: GeneratePackPayload,
    ) {
      const operations = yield* available;
      return yield* Match.value(payload.gameId).pipe(
        Match.when("quiz", () => quiz(operations, userId, payload)),
        Match.when("who-am-i", () => roles(operations, userId, payload)),
        Match.when("signal", () => deck(operations, userId, payload)),
        Match.when("board", () => board(operations, userId, payload)),
        Match.exhaustive,
      );
    });

    // One turn of the conversation that makes a pack; the client holds the conversation.
    const interview = Effect.fn("PackGenerator.interview")(function* (
      userId: string,
      turn: PackInterviewTurn,
    ) {
      if (turn.plan !== undefined && turn.plan.gameId !== turn.gameId) {
        return yield* wrongGamePlan;
      }
      const operations = yield* available;
      yield* quota.consume(userId, "pack-interview");
      return yield* operations.interviewPack(turn);
    });

    return { generate, interview };
  }),
}) {
  static readonly layer = Layer.effect(PackGenerator, PackGenerator.make);
}
