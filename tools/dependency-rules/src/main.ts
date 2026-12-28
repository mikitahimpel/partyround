import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Console, Effect, Layer, Path, Schema } from "effect";
import { formatSummary, formatViolation } from "./report.ts";
import { checkWorkspace } from "./rules.ts";
import { WorkspaceLoader } from "./workspace-loader.ts";

class DependencyRulesFailed extends Schema.TaggedError<DependencyRulesFailed>()(
  "DependencyRulesFailed",
  { message: Schema.String },
) {}

const REPOSITORY_ROOT = new URL("../../../", import.meta.url);

const program = Effect.gen(function* () {
  const path = yield* Path.Path;
  const root = yield* path.fromFileUrl(REPOSITORY_ROOT);
  const loader = yield* WorkspaceLoader;
  const workspace = yield* loader.load(root);
  const violations = checkWorkspace(workspace);
  for (const violation of violations) {
    yield* Console.log(formatViolation(violation));
  }
  const summary = formatSummary(violations);
  if (violations.length > 0) {
    return yield* new DependencyRulesFailed({ message: summary });
  }
  yield* Console.log(summary);
});

const MainLayer = WorkspaceLoader.layer.pipe(Layer.provideMerge(NodeServices.layer));

NodeRuntime.runMain(
  program.pipe(
    Effect.tapError((error) => Console.error(error.message)),
    Effect.provide(MainLayer),
  ),
  { disableErrorReporting: true },
);
