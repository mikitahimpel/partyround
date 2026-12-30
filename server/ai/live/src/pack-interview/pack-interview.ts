import { Array as Arr, Context, Effect, Layer, Match, Option, Schema, SchemaIssue } from "effect";
import { LanguageModel } from "effect/ai";
import { contents } from "@partyround/games";
import { Locale } from "@partyround/protocol-http";
import {
  PackDraft,
  PackInterviewReply,
  type InterviewBrief,
  type PackInterviewTurn,
} from "@partyround/protocol-library";
import { AiGenerationError } from "@partyround/server-ai-contract";
import { toAttemptError } from "../generation-attempts";
import { boardPlan } from "./board-plan";
import { briefOf, BriefSpec, withPlanLength } from "./interview-brief";
import { buildInterviewPrompt, MAX_CHOICES } from "./interview-prompt";
import type { PlanGame } from "./plan-game";
import { quizPlan } from "./quiz-plan";
import { rolesPlan } from "./roles-plan";

// The second try carries the first plan's problems, so the model can repair what it wrote.
const MAX_ATTEMPTS = 2;
const CHOICE_MAX_LENGTH = 60;
const TITLE_MAX_LENGTH = 80;
// Every problem at once, so one repair round can fix them all.
const ALL_ERRORS = { errors: "all" } as const;

// A plan the game refuses: the issues go back to the model on the next try.
class PlanRejected extends Schema.TaggedError<PlanRejected>()("PlanRejected", {
  issues: Schema.String,
}) {}

const formatIssue = SchemaIssue.makeFormatterDefault();

const turnSpecOf = <Spec>(game: PlanGame<Spec, unknown>) =>
  Schema.Struct({
    message: Schema.String,
    choices: Schema.Array(Schema.String),
    brief: BriefSpec,
    plan: Schema.optional(
      Schema.Struct({ title: Schema.String, language: Locale, content: game.spec }),
    ),
  });

const cleanChoices = (choices: ReadonlyArray<string>) =>
  Arr.dedupe(
    choices
      .map((choice) => choice.trim())
      .filter((choice) => choice.length > 0 && choice.length <= CHOICE_MAX_LENGTH),
  ).slice(0, MAX_CHOICES);

const currentPlanOf = <Spec, Content>(
  game: PlanGame<Spec, Content>,
  turn: PackInterviewTurn,
  previous: Option.Option<Content>,
) =>
  Option.match(previous, {
    onNone: () => undefined,
    onSome: (content) =>
      JSON.stringify({
        title: turn.plan?.title,
        language: turn.plan?.language,
        content: game.describe(content),
      }),
  });

const finalError = (error: AiGenerationError | PlanRejected, attempt: number) =>
  error._tag === "PlanRejected"
    ? new AiGenerationError({ message: `Invalid plan: ${error.issues}`, attempt })
    : error;

const decodeDraft = Schema.decodeUnknownEffect(PackDraft);

const checkedDraft = (draft: unknown) =>
  decodeDraft(draft, ALL_ERRORS).pipe(
    Effect.mapError((error) => new PlanRejected({ issues: formatIssue(error.issue) })),
  );

const runInterview = Effect.fnUntraced(function* <Spec, Content>(
  languageModel: LanguageModel.LanguageModel,
  game: PlanGame<Spec, Content>,
  turn: PackInterviewTurn,
) {
  const previous = Schema.decodeUnknownOption(game.content)(turn.plan?.content);
  const spec = turnSpecOf(game as PlanGame<Spec, unknown>);
  const promptFor = (feedback: string | undefined) =>
    buildInterviewPrompt({
      locale: turn.locale,
      guide: contents[turn.gameId].authoringGuide,
      fields: game.fields,
      size: game.size,
      lengthBrief: game.lengthBrief,
      naming: game.naming,
      messages: turn.messages,
      currentPlan: currentPlanOf(game, turn, previous),
      writeNow: turn.writeNow === true,
      feedback,
    });

  const briefWithPlan = (brief: InterviewBrief, content: unknown) =>
    Option.match(Schema.decodeUnknownOption(game.content)(content), {
      onNone: () => brief,
      onSome: (decoded) =>
        game.lengthOf === undefined ? brief : withPlanLength(brief, game.lengthOf(decoded)),
    });

  // Questions a reader would find broken go back for one repair; a plan that still has them on
  // the last try reaches the host, who can fix a question in the editor.
  const reviewed = (problems: ReadonlyArray<string>, lastTry: boolean) =>
    problems.length === 0 || lastTry
      ? Effect.void
      : Effect.fail(new PlanRejected({ issues: problems.join("\n") }));

  const replyOf = Effect.fnUntraced(function* (answer: typeof spec.Type, lastTry: boolean) {
    const message = answer.message.trim();
    const choices = cleanChoices(answer.choices);
    if (answer.plan === undefined) {
      const brief = briefOf(answer.brief, false);
      return PackInterviewReply.cases.Reply.make({ message, choices, brief });
    }
    const title = answer.plan.title.trim().slice(0, TITLE_MAX_LENGTH).trim();
    const frame = { title, language: answer.plan.language };
    yield* reviewed(game.problems(answer.plan.content, frame), lastTry);
    const content = game.assemble(answer.plan.content, frame, Option.getOrUndefined(previous));
    const plan = yield* checkedDraft({ gameId: turn.gameId, ...frame, content });
    const brief = briefWithPlan(briefOf(answer.brief, true), plan.content);
    return PackInterviewReply.cases.Plan.make({ message, choices, brief, plan });
  });

  const once = (number: number, feedback: string | undefined) =>
    languageModel
      .generateObject({ prompt: promptFor(feedback), schema: spec, objectName: "interviewTurn" })
      .pipe(
        Effect.mapError(toAttemptError(number)),
        Effect.flatMap((response) => replyOf(response.value, number >= MAX_ATTEMPTS)),
      );

  const attempt = (
    number: number,
    feedback: string | undefined,
  ): Effect.Effect<PackInterviewReply, AiGenerationError> =>
    once(number, feedback).pipe(
      Effect.catch((error) => {
        if (number >= MAX_ATTEMPTS) return Effect.fail(finalError(error, number));
        const next = error._tag === "PlanRejected" ? error.issues : feedback;
        return attempt(number + 1, next);
      }),
    );

  return yield* attempt(1, undefined);
});

export class PackInterviewService extends Context.Service<PackInterviewService>()(
  "PackInterviewService",
  {
    make: Effect.gen(function* () {
      const languageModel = yield* LanguageModel.LanguageModel;

      const turn = Effect.fn("PackInterviewService.turn")(function* (input: PackInterviewTurn) {
        return yield* Match.value(input.gameId).pipe(
          Match.when("quiz", () => runInterview(languageModel, quizPlan, input)),
          Match.when("who-am-i", () => runInterview(languageModel, rolesPlan, input)),
          Match.when("board", () => runInterview(languageModel, boardPlan, input)),
          Match.exhaustive,
        );
      });

      return { turn };
    }),
  },
) {
  static readonly layer = Layer.effect(PackInterviewService, PackInterviewService.make);
}
