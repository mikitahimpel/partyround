import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Console, Effect, FileSystem, Path, Schema } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import { affectedFilters } from "./affected.ts";
import { AuditFailed, discoverPreviews, runAudit } from "./audit.ts";
import {
  compareWithBaseline,
  countByRule,
  formatBaseline,
  formatFailures,
  type Baseline,
} from "./report.ts";
import { routesFor, selectRoutes, type StageData } from "./routes.ts";
import { startStage, startWeb } from "./servers.ts";

/**
 * pnpm --filter @partyround/web-visual-audit run audit [options]
 *
 *   --only <a,b>           routes whose id contains one of these
 *   --changed-since <ref>  routes the files changed since <ref> can reach (local runs)
 *   --base-url <url>       audit a running web app instead of starting the stage and Vite;
 *                          app pages need the stage, so they are left out
 *   --update-baseline      write every problem found to baseline.json
 */

const REPOSITORY_ROOT = new URL("../../../../", import.meta.url);
const PACKAGE_DIR = "platforms/web/visual-audit";
const BASELINE_FILE = `${PACKAGE_DIR}/baseline.json`;
const REPORT_DIR = `${PACKAGE_DIR}/report`;

const flag = (name: string): string | undefined => {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
};

const decodeBaseline = Schema.decodeUnknownEffect(
  Schema.fromJsonString(Schema.Array(Schema.String)),
);

const fail = (message: string) => (cause: unknown) =>
  new AuditFailed({ message: `${message}: ${String(cause)}` });

const readBaseline = Effect.fn("VisualAudit.readBaseline")(function* (file: string) {
  const fs = yield* FileSystem.FileSystem;
  const exists = yield* fs.exists(file).pipe(Effect.orElseSucceed(() => false));
  if (!exists) return [] as Baseline;
  const text = yield* fs.readFileString(file).pipe(Effect.mapError(fail("read the baseline")));
  return yield* decodeBaseline(text).pipe(Effect.mapError(fail(`${BASELINE_FILE} is not a list`)));
});

const changedSince = Effect.fn("VisualAudit.changedSince")(function* (root: string, ref: string) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const run = (args: ReadonlyArray<string>) =>
    spawner
      .string(ChildProcess.make("git", [...args], { cwd: root }))
      .pipe(Effect.mapError(fail("git diff")));
  const committed = yield* run(["diff", "--name-only", `${ref}...HEAD`]);
  const working = yield* run(["diff", "--name-only", "HEAD"]);
  return `${committed}\n${working}`.split("\n").filter((line) => line !== "");
});

/** Route filters from the options: `null` to audit nothing. */
const filtersFrom = Effect.fn("VisualAudit.filters")(function* (root: string) {
  const only = flag("--only");
  if (only !== undefined) return only.split(",");
  const since = flag("--changed-since");
  if (since === undefined) return [];
  const affected = affectedFilters(yield* changedSince(root, since));
  if (affected === null) return [];
  return affected.length === 0 ? null : affected;
});

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* path.fromFileUrl(REPOSITORY_ROOT);
  const filters = yield* filtersFrom(root);
  if (filters === null) {
    yield* Console.log("visual audit: the change reaches no audited page");
    return;
  }

  const givenUrl = flag("--base-url");
  const stage: StageData | null = givenUrl === undefined ? yield* startStage(root) : null;
  const baseUrl = givenUrl ?? (yield* startWeb(root, stage!.apiOrigin));
  const previews = yield* discoverPreviews(baseUrl);
  const placeholder = { lobbyCode: "", gameCode: "", packId: "", nightId: "" };
  const all = routesFor(
    stage ?? { ...placeholder, apiOrigin: "", host: { email: "", password: "" } },
    previews,
  ).filter((route) => stage !== null || (!route.signedIn && route.id !== "join"));
  const routes = selectRoutes(all, filters);

  const reportDir = path.join(root, REPORT_DIR);
  const shotsDir = path.join(reportDir, "screenshots");
  yield* fs.remove(reportDir, { recursive: true }).pipe(Effect.ignore);
  yield* fs.makeDirectory(shotsDir, { recursive: true }).pipe(Effect.mapError(fail("mkdir")));

  const baselineFile = path.join(root, BASELINE_FILE);
  const baseline = yield* readBaseline(baselineFile);
  const started = Date.now();
  const matrix = "2 languages × 4 widths × 2 themes";
  yield* Console.log(`visual audit: ${routes.length} routes × ${matrix}`);
  const { findings, screenshots, focusStops } = yield* runAudit({
    baseUrl,
    stage,
    routes,
    baseline: new Set(baseline),
    shotsDir,
  });
  const audited = new Set(routes.map((route) => route.id));
  const { failures, gone } = compareWithBaseline(findings, baseline, audited);
  const counts = countByRule(findings, failures);
  const report = {
    durationMs: Date.now() - started,
    routes: [...audited],
    screenshots,
    focusStops,
    counts,
    failures,
    gone,
    findings,
  };
  yield* fs
    .writeFileString(path.join(reportDir, "report.json"), `${JSON.stringify(report, null, 2)}\n`)
    .pipe(Effect.mapError(fail("write the report")));
  // The baseline this run would write. Text is a pixel or two wider in Chromium on Linux than on
  // macOS, so the baseline CI holds the code to is the one CI measured: take it from here.
  yield* fs
    .writeFileString(
      path.join(reportDir, "baseline.json"),
      formatBaseline(findings, baseline, audited),
    )
    .pipe(Effect.mapError(fail("write the baseline candidate")));

  if (process.argv.includes("--update-baseline")) {
    yield* fs
      .writeFileString(baselineFile, formatBaseline(findings, baseline, audited))
      .pipe(Effect.mapError(fail("write the baseline")));
  }
  for (const count of counts) {
    yield* Console.log(`  ${count.rule}: ${count.problems} problems, ${count.failing} new`);
  }
  if (gone.length > 0) {
    yield* Console.log(
      `visual audit: ${gone.length} baseline entries no longer show; remove them:`,
    );
    yield* Console.log(gone.map((signature) => `  ${signature}`).join("\n"));
  }
  const seconds = Math.round(report.durationMs / 1000);
  if (failures.length > 0 && !process.argv.includes("--update-baseline")) {
    yield* Console.log(formatFailures(failures));
    return yield* new AuditFailed({
      message: `visual audit: new layout problems (report in ${REPORT_DIR}, ${seconds}s)`,
    });
  }
  yield* Console.log(`visual audit: no new problems (${seconds}s, ${screenshots} screenshots)`);
}).pipe(Effect.scoped);

NodeRuntime.runMain(
  program.pipe(
    Effect.tapError((error) => Console.error(error.message)),
    Effect.provide(NodeServices.layer),
  ),
  { disableErrorReporting: true },
);
