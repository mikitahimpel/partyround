import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Console, Effect, FileSystem, Path, Schema } from "effect";
import { compareWithBaseline, countViolations, formatBaseline, type Baseline } from "./baseline.ts";
import { APP_SOURCE, UI_SOURCE } from "./component-resolver.ts";
import { lintProject, type Violation } from "./lint.ts";
import { RULES, type RuleId } from "./rules.ts";
import { readSvelteFile, type SvelteFile } from "./svelte-file.ts";

class StyleLintFailed extends Schema.TaggedError<StyleLintFailed>()("StyleLintFailed", {
  message: Schema.String,
}) {}

const REPOSITORY_ROOT = new URL("../../../", import.meta.url);
const BASELINE_FILE = "tools/style-lint/baseline.json";
const UPDATE_FLAG = "--update-baseline";
const SOURCE_ROOTS = [APP_SOURCE, UI_SOURCE];
const SKIPPED_DIRECTORIES = new Set(["node_modules", ".svelte-kit", "paraglide"]);
const UPDATE_HINT = "pnpm --filter @partyround/style-lint baseline";

const toFailure = (message: string) => (cause: unknown) =>
  new StyleLintFailed({ message: `${message}: ${String(cause)}` });

const decodeBaseline = Schema.decodeUnknownEffect(
  Schema.fromJsonString(Schema.Record(Schema.String, Schema.Record(Schema.String, Schema.Number))),
);

const formatViolation = (violation: Violation): string =>
  `${violation.path}:${violation.line}  ${violation.rule}  ${violation.detail}`;

const formatCounts = (violations: ReadonlyArray<Violation>): string => {
  const rules = Object.keys(RULES) as Array<RuleId>;
  return rules
    .map((rule) => `  ${rule}: ${violations.filter((v) => v.rule === rule).length}`)
    .join("\n");
};

const loadSources = Effect.fn("StyleLint.loadSources")(function* (root: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const walk = (dir: string): Effect.Effect<Array<string>, StyleLintFailed> =>
    fs.readDirectoryEntries(path.join(root, dir)).pipe(
      Effect.mapError(toFailure(`cannot list ${dir}`)),
      Effect.flatMap((entries) =>
        Effect.forEach(entries, (entry) => {
          const child = `${dir}/${entry.name}`;
          if (entry.type === "Directory" && !SKIPPED_DIRECTORIES.has(entry.name)) {
            return walk(child);
          }
          const isSource = child.endsWith(".svelte") || child.endsWith(".ts");
          return Effect.succeed(entry.type === "File" && isSource ? [child] : []);
        }),
      ),
      Effect.map((nested) => nested.flat()),
    );
  const paths = (yield* Effect.forEach(SOURCE_ROOTS, walk)).flat();
  const texts = yield* Effect.forEach(paths, (relative) =>
    fs.readFileString(path.join(root, relative)).pipe(
      Effect.mapError(toFailure(`cannot read ${relative}`)),
      Effect.map((text) => [relative, text] as const),
    ),
  );
  return new Map(texts);
});

const parseProject = (sources: ReadonlyMap<string, string>) =>
  Effect.forEach(
    [...sources].filter(([path]) => path.endsWith(".svelte")),
    ([path, text]) =>
      Effect.try({
        try: () => [path, readSvelteFile(text)] as const,
        catch: toFailure(`cannot parse ${path}`),
      }),
  ).pipe(Effect.map((entries) => new Map<string, SvelteFile>(entries)));

const readBaseline = Effect.fn("StyleLint.readBaseline")(function* (root: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const file = path.join(root, BASELINE_FILE);
  const exists = yield* fs.exists(file).pipe(Effect.orElseSucceed(() => false));
  if (!exists) {
    return {} as Baseline;
  }
  const text = yield* fs.readFileString(file).pipe(Effect.mapError(toFailure("cannot read")));
  return (yield* decodeBaseline(text).pipe(
    Effect.mapError(toFailure(`${BASELINE_FILE} is not a baseline`)),
  )) as Baseline;
});

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* path.fromFileUrl(REPOSITORY_ROOT);
  const sources = yield* loadSources(root);
  const project = yield* parseProject(sources);
  const violations = lintProject(project, sources, sources);

  if (process.argv.includes(UPDATE_FLAG)) {
    const baseline = formatBaseline(countViolations(violations));
    yield* fs
      .writeFileString(path.join(root, BASELINE_FILE), baseline)
      .pipe(Effect.mapError(toFailure(`cannot write ${BASELINE_FILE}`)));
    yield* Console.log(`style lint: baseline holds ${violations.length} violations`);
    yield* Console.log(formatCounts(violations));
    return;
  }

  const baseline = yield* readBaseline(root);
  const { over, fixed } = compareWithBaseline(violations, baseline);
  for (const violation of over) {
    yield* Console.log(formatViolation(violation));
  }
  if (over.length > 0) {
    const rules = [...new Set(over.map((violation) => violation.rule))];
    const help = rules.map((rule) => `  ${rule}: ${RULES[rule]}`).join("\n");
    return yield* new StyleLintFailed({
      message: `style lint: new violations over the baseline (${BASELINE_FILE})\n${help}`,
    });
  }
  if (fixed.length > 0) {
    return yield* new StyleLintFailed({
      message: [
        `style lint: fewer violations than the baseline holds; run \`${UPDATE_HINT}\``,
        ...fixed,
      ].join("\n"),
    });
  }
  yield* Console.log(`style lint: no new violations (${violations.length} in the baseline)`);
});

NodeRuntime.runMain(
  program.pipe(
    Effect.tapError((error) => Console.error(error.message)),
    Effect.provide(NodeServices.layer),
  ),
  { disableErrorReporting: true },
);
