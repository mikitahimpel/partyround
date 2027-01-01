import { Context, type Effect } from "effect";
import type { JudgeRequest, JudgeVerdict } from "@partyround/game-sdk";

/**
 * The room's AI judge for typed answers (docs/board-hostless.md). It never fails: no AI, a spent
 * quota or a broken reply all answer "unsure", and the players vote instead. `ownerId` is the
 * room's host, whose AI quota pays for the call.
 */
export type AnswerJudgeShape = {
  readonly judge: (request: JudgeRequest, ownerId: string) => Effect.Effect<JudgeVerdict>;
};

export class AnswerJudge extends Context.Service<AnswerJudge, AnswerJudgeShape>()("AnswerJudge") {}
