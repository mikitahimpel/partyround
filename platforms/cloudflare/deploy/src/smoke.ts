// The deploy workflow's last step: is the production home page up, with its security headers?
import { NodeRuntime } from "@effect/platform-node";
import { Console, Effect } from "effect";
import { FetchHttpClient } from "effect/http";
import { checkProduction, smokeTarget } from "./smoke-check.ts";

const smoke = Effect.gen(function* () {
  const target = yield* smokeTarget;
  yield* checkProduction(target);
  yield* Console.log(`Production smoke check passed at ${target.origin}.`);
});

NodeRuntime.runMain(smoke.pipe(Effect.provide(FetchHttpClient.layer)));
