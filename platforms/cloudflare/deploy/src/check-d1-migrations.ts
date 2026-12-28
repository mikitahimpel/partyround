// CI's guard on the D1 migration files: ordered, unedited, and all in d1-migrations.lock.json.
import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Console, Effect } from "effect";
import { readValidatedMigrations } from "./d1-migrations.ts";

const check = Effect.gen(function* () {
  const migrations = yield* readValidatedMigrations();
  yield* Console.log(`Validated ${migrations.length} ordered, immutable D1 migrations.`);
});

NodeRuntime.runMain(check.pipe(Effect.provide(NodeServices.layer)));
