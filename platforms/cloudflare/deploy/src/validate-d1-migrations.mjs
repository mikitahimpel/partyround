import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
export const repositoryRoot = resolve(scriptDirectory, "../../../..");
export const migrationsDirectory = resolve(repositoryRoot, "server/db/src/migrations/d1");
export const migrationLockPath = resolve(scriptDirectory, "../d1-migrations.lock.json");

export const sha256 = (value) => createHash("sha256").update(value).digest("hex");

export const validateMigrationSet = (migrations, lock) => {
  if (lock.version !== 1 || !Array.isArray(lock.migrations)) {
    throw new Error("The D1 migration lock file has an unsupported format.");
  }

  const ordered = [...migrations].sort((left, right) => left.name.localeCompare(right.name));
  const locked = lock.migrations;

  if (ordered.length !== locked.length) {
    throw new Error(
      "D1 migration files and d1-migrations.lock.json differ. Append new migrations to the lock; never delete or rename an applied migration.",
    );
  }

  ordered.forEach((migration, index) => {
    const expectedPrefix = String(index).padStart(4, "0");
    if (!new RegExp(`^${expectedPrefix}_[a-z0-9_]+\\.sql$`).test(migration.name)) {
      throw new Error(
        `D1 migration ${migration.name} is out of order; expected sequence ${expectedPrefix}.`,
      );
    }

    const lockedMigration = locked[index];
    if (lockedMigration?.name !== migration.name) {
      throw new Error(
        `D1 migration order changed at ${migration.name}. Applied migrations are immutable.`,
      );
    }
    if (lockedMigration.sha256 !== migration.sha256) {
      throw new Error(
        `D1 migration ${migration.name} changed after being locked. Add a new migration instead of editing an existing one.`,
      );
    }
  });

  return ordered;
};

export const readValidatedMigrations = async () => {
  const names = (await readdir(migrationsDirectory)).filter((name) => name.endsWith(".sql")).sort();
  const migrations = await Promise.all(
    names.map(async (name) => {
      const contents = await readFile(resolve(migrationsDirectory, name), "utf8");
      return { name, contents, sha256: sha256(contents) };
    }),
  );
  const lock = JSON.parse(await readFile(migrationLockPath, "utf8"));
  return validateMigrationSet(migrations, lock);
};

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const migrations = await readValidatedMigrations();
    process.stdout.write(`Validated ${migrations.length} ordered, immutable D1 migrations.\n`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
