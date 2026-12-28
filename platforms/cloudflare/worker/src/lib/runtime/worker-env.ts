import { ConfigProvider, Context, Layer } from "effect";
import type { Env } from "../../env";

export class WorkerEnv extends Context.Service<WorkerEnv, Env>()("WorkerEnv") {
  static readonly layer = (env: Env) =>
    Layer.mergeAll(
      Layer.succeed(WorkerEnv, env),
      ConfigProvider.layer(ConfigProvider.fromUnknown(env)),
    );
}
