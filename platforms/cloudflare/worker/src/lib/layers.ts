import { Layer } from "effect";
import { CoreServicesLive } from "./runtime/app-layer";
import { WorkerEnv } from "./runtime/worker-env";
import type { Env } from "../env";

export const buildWorkerLayer = (env: Env) =>
  CoreServicesLive.pipe(Layer.provide(WorkerEnv.layer(env)));
