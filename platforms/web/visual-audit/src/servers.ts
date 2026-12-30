import { createServer } from "node:net";
import { Effect, Schedule, Schema, Stream } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import type { StageData } from "./routes.ts";

/**
 * The two processes the audit looks at, each behind its own boundary: the playtest stage (the
 * API Worker in workerd with seeded data, `@partyround/cloudflare-playtest serve`) and the web
 * app's Vite dev server pointed at it. `/dev` pages exist only in dev, so it is not a build.
 */
export class ServerFailed extends Schema.TaggedError<ServerFailed>()("ServerFailed", {
  message: Schema.String,
}) {}

const StageLine = Schema.Struct({
  apiOrigin: Schema.String,
  host: Schema.Struct({ email: Schema.String, password: Schema.String }),
  packId: Schema.String,
  nightId: Schema.String,
  lobbyCode: Schema.String,
  gameCode: Schema.String,
});
const decodeStage = Schema.decodeUnknownEffect(Schema.fromJsonString(StageLine));

// workerd boots, D1 migrates and two tables sit down: a cold CI runner needs a while.
const STAGE_TIMEOUT = "4 minutes";
// The first request makes Vite optimise every dependency.
const WEB_TIMEOUT = "3 minutes";
const READY_POLL = "500 millis";

const failed = (message: string) => (cause: unknown) =>
  new ServerFailed({ message: `${message}: ${String(cause)}` });

const freePort = Effect.callback<number, ServerFailed>((resume) => {
  const server = createServer();
  server.once("error", (error) => resume(Effect.fail(failed("no free port")(error))));
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    const port = typeof address === "object" && address !== null ? address.port : 0;
    server.close(() => resume(Effect.succeed(port)));
  });
});

const linesOf = (stream: Stream.Stream<Uint8Array, unknown>) =>
  stream.pipe(Stream.decodeText(), Stream.splitLines);

/** Boots the stage for the life of the scope and reads the data it seeded. */
export const startStage = (repositoryRoot: string) =>
  Effect.gen(function* () {
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
    const command = ChildProcess.make(
      "pnpm",
      ["--silent", "--filter", "@partyround/cloudflare-playtest", "run", "serve"],
      { cwd: repositoryRoot, extendEnv: true, stderr: "inherit" },
    );
    const handle = yield* spawner.spawn(command).pipe(Effect.mapError(failed("stage")));
    const line = yield* linesOf(handle.stdout).pipe(
      Stream.filter((text) => text.startsWith("{")),
      Stream.runHead,
      Effect.timeout(STAGE_TIMEOUT),
      Effect.mapError(failed("the stage printed no data")),
    );
    if (line._tag === "None") {
      return yield* new ServerFailed({ message: "the stage exited before it was ready" });
    }
    return (yield* decodeStage(line.value).pipe(
      Effect.mapError(failed("the stage printed something else")),
    )) as StageData;
  });

const waitForHttp = (url: string) =>
  Effect.tryPromise(() => fetch(url)).pipe(
    Effect.filterOrFail((response) => response.status < 500),
    Effect.retry({ schedule: Schedule.spaced(READY_POLL) }),
    Effect.timeout(WEB_TIMEOUT),
    Effect.mapError(failed(`${url} did not answer`)),
  );

/** Runs the web app's dev server against `apiOrigin`; answers with its base URL. */
export const startWeb = (repositoryRoot: string, apiOrigin: string) =>
  Effect.gen(function* () {
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
    const port = yield* freePort;
    const command = ChildProcess.make(
      "pnpm",
      ["exec", "vp", "dev", "--port", String(port), "--strictPort", "--host", "localhost"],
      {
        cwd: `${repositoryRoot}/platforms/web/app`,
        extendEnv: true,
        env: { PARTYROUND_API_ORIGIN: apiOrigin },
        stdout: "ignore",
        stderr: "inherit",
      },
    );
    yield* spawner.spawn(command).pipe(Effect.mapError(failed("web dev server")));
    const baseUrl = `http://localhost:${port}`;
    yield* waitForHttp(`${baseUrl}/dev/room`);
    return baseUrl;
  });
