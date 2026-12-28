import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { Effect, FileSystem, Path, Schema } from "effect";

// drizzle-kit writes here; the server's tests read the same files.
export const MIGRATIONS_DIRECTORY = fileURLToPath(
  new URL("../../../../server/db/src/migrations/d1", import.meta.url),
);
export const MIGRATION_LOCK_PATH = fileURLToPath(
  new URL("../d1-migrations.lock.json", import.meta.url),
);
// Alchemy refuses a folder holding drizzle-kit 0.x's meta/_journal.json (DrizzleV0LayoutError),
// so the stack hands it a copy of the locked .sql files alone.
export const STAGED_MIGRATIONS_DIRECTORY = fileURLToPath(
  new URL("../.d1-migrations", import.meta.url),
);

const SEQUENCE_DIGITS = 4;
const MIGRATION_EXTENSION = ".sql";

export interface Migration {
  readonly name: string;
  readonly contents: string;
  readonly sha256: string;
}

const MigrationLock = Schema.Struct({
  version: Schema.Literal(1),
  migrations: Schema.Array(Schema.Struct({ name: Schema.String, sha256: Schema.String })),
});
export type MigrationLock = typeof MigrationLock.Type;

export class MigrationLockError extends Schema.TaggedError<MigrationLockError>()(
  "MigrationLockError",
  { message: Schema.String },
) {}

export const sha256 = (contents: string): string =>
  createHash("sha256").update(contents).digest("hex");

const expectedNamePattern = (index: number): RegExp => {
  const sequence = String(index).padStart(SEQUENCE_DIGITS, "0");
  return new RegExp(`^${sequence}_[a-z0-9_]+\\.sql$`);
};

const migrationProblem = (
  migration: Migration,
  index: number,
  locked: MigrationLock["migrations"][number] | undefined,
): string | undefined => {
  if (!expectedNamePattern(index).test(migration.name)) {
    const sequence = String(index).padStart(SEQUENCE_DIGITS, "0");
    return `D1 migration ${migration.name} is out of order; expected sequence ${sequence}.`;
  }
  if (locked?.name !== migration.name) {
    return `D1 migration order changed at ${migration.name}. Applied migrations are immutable.`;
  }
  if (locked.sha256 !== migration.sha256) {
    return (
      `D1 migration ${migration.name} changed after being locked. ` +
      "Add a new migration instead of editing an existing one."
    );
  }
  return undefined;
};

/**
 * Checks that the migration files are exactly the locked ones, in order and unedited, with new
 * files only appended. Returns them sorted by name, the order they apply in.
 */
export const validateMigrationSet = Effect.fn("validateMigrationSet")(function* (
  migrations: ReadonlyArray<Migration>,
  lock: MigrationLock,
) {
  const ordered = [...migrations].sort((left, right) => left.name.localeCompare(right.name));
  if (ordered.length !== lock.migrations.length) {
    return yield* new MigrationLockError({
      message:
        "D1 migration files and d1-migrations.lock.json differ. Append new migrations to the " +
        "lock; never delete or rename an applied migration.",
    });
  }
  for (const [index, migration] of ordered.entries()) {
    const problem = migrationProblem(migration, index, lock.migrations[index]);
    if (problem !== undefined) {
      return yield* new MigrationLockError({ message: problem });
    }
  }
  return ordered;
});

const readMigrationLock = Effect.fn("readMigrationLock")(function* () {
  const fs = yield* FileSystem.FileSystem;
  const text = yield* fs.readFileString(MIGRATION_LOCK_PATH);
  return yield* Schema.decodeUnknownEffect(Schema.fromJsonString(MigrationLock))(text).pipe(
    Effect.mapError(
      () =>
        new MigrationLockError({
          message: "The D1 migration lock file has an unsupported format.",
        }),
    ),
  );
});

const readMigrationFiles = Effect.fn("readMigrationFiles")(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const entries = yield* fs.readDirectory(MIGRATIONS_DIRECTORY);
  const names = entries.filter((name) => name.endsWith(MIGRATION_EXTENSION)).sort();
  return yield* Effect.forEach(names, (name) =>
    fs
      .readFileString(path.join(MIGRATIONS_DIRECTORY, name))
      .pipe(Effect.map((contents): Migration => ({ name, contents, sha256: sha256(contents) }))),
  );
});

/** The migration files, checked against d1-migrations.lock.json. */
export const readValidatedMigrations = Effect.fn("readValidatedMigrations")(function* () {
  const migrations = yield* readMigrationFiles();
  const lock = yield* readMigrationLock();
  return yield* validateMigrationSet(migrations, lock);
});

/**
 * Copies the validated migrations into STAGED_MIGRATIONS_DIRECTORY, replacing what a previous
 * run left there, and returns that folder for the D1 resource's `migrations`.
 */
export const stageMigrations = Effect.fn("stageMigrations")(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const migrations = yield* readValidatedMigrations();
  yield* fs.remove(STAGED_MIGRATIONS_DIRECTORY, { recursive: true, force: true });
  yield* fs.makeDirectory(STAGED_MIGRATIONS_DIRECTORY, { recursive: true });
  yield* Effect.forEach(migrations, (migration) =>
    fs.writeFileString(path.join(STAGED_MIGRATIONS_DIRECTORY, migration.name), migration.contents),
  );
  return STAGED_MIGRATIONS_DIRECTORY;
});
