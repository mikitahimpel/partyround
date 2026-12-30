import { Effect, Exit, Scope } from "effect";
import type { TestProject } from "vitest/node";
import { localWorker } from "@partyround/cloudflare/local-worker";

declare module "vitest" {
  export interface ProvidedContext {
    readonly apiUrl: string;
  }
}

// One Worker for every game's playthrough: each opens rooms of its own, so they never meet.
export default async function setup(project: TestProject) {
  const scope = await Effect.runPromise(Scope.make());
  const worker = await Effect.runPromise(localWorker.pipe(Scope.provide(scope)));
  project.provide("apiUrl", worker.origin);
  return () => Effect.runPromise(Scope.close(scope, Exit.void));
}
