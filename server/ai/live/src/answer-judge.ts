import { Context, Effect, Layer, Schema } from "effect";
import { LanguageModel } from "effect/ai";
import { JudgeVerdict, type JudgeRequest } from "@partyround/game-sdk";
import { toAttemptError } from "./generation-attempts";

const LANGUAGE_NAMES = { en: "English", ru: "Russian" } as const;
// One try: a failure reads as "unsure" and the players vote, which is quicker than a retry.
const ONLY_ATTEMPT = 1;

const VerdictSpec = Schema.Struct({ verdict: JudgeVerdict });

const quoted = (text: string) => JSON.stringify(text);

export const buildJudgePrompt = (request: JudgeRequest): string =>
  [
    "You judge one answer in a party quiz game. Players typed it on a phone, fast.",
    `The game is in ${LANGUAGE_NAMES[request.locale]}.`,
    "",
    `Question: ${quoted(request.question)}`,
    `Correct answer: ${quoted(request.answer)}`,
    request.aliases.length === 0
      ? "No other accepted spellings."
      : `Also accepted: ${request.aliases.map(quoted).join(", ")}`,
    `Player's answer: ${quoted(request.response)}`,
    "",
    'Reply "yes" when it is the correct answer despite typos, transliteration, word order,',
    "a missing article, or a partial name that clearly identifies the same thing.",
    'Reply "no" when it names something else, is too vague to identify the answer, or only',
    "repeats words of the question.",
    'Reply "unsure" when reasonable players could disagree; they will vote.',
    'Return only JSON: {"verdict":"yes"|"no"|"unsure"}.',
  ].join("\n");

export class AnswerJudgeService extends Context.Service<AnswerJudgeService>()(
  "AnswerJudgeService",
  {
    make: Effect.gen(function* () {
      const languageModel = yield* LanguageModel.LanguageModel;

      const judge = Effect.fn("AnswerJudgeService.judge")(function* (request: JudgeRequest) {
        const response = yield* languageModel
          .generateObject({
            prompt: buildJudgePrompt(request),
            schema: VerdictSpec,
            objectName: "verdict",
          })
          .pipe(Effect.mapError(toAttemptError(ONLY_ATTEMPT)));
        return response.value.verdict;
      });

      return { judge };
    }),
  },
) {
  static readonly layer = Layer.effect(AnswerJudgeService, AnswerJudgeService.make);
}
