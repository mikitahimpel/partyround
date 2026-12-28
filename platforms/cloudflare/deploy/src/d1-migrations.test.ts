import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import {
  type Migration,
  type MigrationLock,
  readValidatedMigrations,
  validateMigrationSet,
} from "./d1-migrations.ts";

const migrations: ReadonlyArray<Migration> = [
  {
    name: "0000_initial.sql",
    contents: "CREATE TABLE `user` (`id` text PRIMARY KEY);",
    sha256: "hash-0",
  },
  {
    name: "0001_questions.sql",
    contents: "CREATE TABLE `question` (`id` text PRIMARY KEY);",
    sha256: "hash-1",
  },
];

const lock: MigrationLock = {
  version: 1,
  migrations: migrations.map(({ name, sha256 }) => ({ name, sha256 })),
};

const failureOf = (candidates: ReadonlyArray<Migration>) =>
  validateMigrationSet(candidates, lock).pipe(
    Effect.flip,
    Effect.map((error) => error.message),
  );

describe("validateMigrationSet", () => {
  it.effect("returns the locked migrations in apply order", () =>
    Effect.gen(function* () {
      const reversed = [...migrations].reverse();
      expect(yield* validateMigrationSet(reversed, lock)).toEqual(migrations);
    }),
  );

  it.effect("refuses an edited migration", () =>
    Effect.gen(function* () {
      const edited = [{ ...migrations[0]!, sha256: "edited" }, migrations[1]!];
      expect(yield* failureOf(edited)).toMatch(/changed after being locked/);
    }),
  );

  it.effect("refuses a deleted, unlocked or out-of-sequence migration", () =>
    Effect.gen(function* () {
      expect(yield* failureOf(migrations.slice(1))).toMatch(/differ/);
      const renamed = [migrations[0]!, { ...migrations[1]!, name: "0001_renamed.sql" }];
      expect(yield* failureOf(renamed)).toMatch(/order changed/);
      const skipped = [migrations[0]!, { ...migrations[1]!, name: "0002_questions.sql" }];
      expect(yield* failureOf(skipped)).toMatch(/out of order/);
    }),
  );
});

describe("readValidatedMigrations", () => {
  it.effect("accepts the repository's migrations and lock", () =>
    Effect.gen(function* () {
      const validated = yield* readValidatedMigrations();
      expect(validated.length).toBeGreaterThan(0);
    }).pipe(Effect.provide(NodeServices.layer)),
  );
});
