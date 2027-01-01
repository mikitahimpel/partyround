import { Layer } from "effect";
import type { JudgeVerdict } from "@partyround/game-sdk";
import { answerJudgeLive } from "./platform/room/answer-judge";
import { CoreServicesLive, JudgeServicesLive } from "./runtime/app-layer";
import { WorkerEnv } from "./runtime/worker-env";
import type { Env } from "../env";

export const buildWorkerLayer = (env: Env) =>
  CoreServicesLive.pipe(Layer.provide(WorkerEnv.layer(env)));

/** The room's AI judge, with `verdicts` remembered across the calls of one room. */
export const buildAnswerJudgeLayer = (env: Env, verdicts: Map<string, JudgeVerdict>) =>
  answerJudgeLive(verdicts).pipe(
    Layer.provide(JudgeServicesLive),
    Layer.provide(WorkerEnv.layer(env)),
  );
