import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, it } from "node:test";
import {
  buildLegacyLedgerStatements,
  extractCreatedObjects,
  findDatabaseId,
  findLegacyBaseline,
  normalizeCreateSql,
  parseWranglerJson,
} from "./apply-d1-migrations.mjs";
import { validateProductionAuthConfig } from "./production-config.ts";
import { validateMigrationSet } from "./validate-d1-migrations.mjs";
import { validateSmokeResponse } from "./smoke-production.mjs";

const validEnvironment = {
  BETTER_AUTH_SECRET: "abcdefghijklmnopqrstuvwxyz-1234567890",
  BETTER_AUTH_URL: "https://partyround.app/api/auth",
};

describe("production configuration", () => {
  it("accepts a strong secret and public HTTPS URL", () => {
    const config = validateProductionAuthConfig(validEnvironment);
    assert.equal(config.url.origin, "https://partyround.app");
  });

  it("rejects missing, weak, insecure, and local auth settings", () => {
    assert.throws(() => validateProductionAuthConfig({}), /BETTER_AUTH_SECRET is required/);
    assert.throws(
      () =>
        validateProductionAuthConfig({
          BETTER_AUTH_SECRET: "short",
          BETTER_AUTH_URL: "http://localhost:5173/api/auth",
        }),
      /at least 32 characters[\s\S]*must use https/,
    );
    assert.throws(
      () =>
        validateProductionAuthConfig({
          ...validEnvironment,
          BETTER_AUTH_URL: "https://localhost/api/auth",
        }),
      /must not use a localhost/,
    );
  });
});

describe("D1 migration safety", () => {
  const migrations = [
    {
      name: "0000_initial.sql",
      contents:
        "CREATE TABLE `user` (`id` text PRIMARY KEY); CREATE UNIQUE INDEX `user_id` ON `user` (`id`);",
      sha256: "hash-0",
    },
    {
      name: "0001_questions.sql",
      contents: "CREATE TABLE `question` (`id` text PRIMARY KEY);",
      sha256: "hash-1",
    },
  ];

  it("locks migration order and contents", () => {
    const lock = {
      version: 1,
      migrations: migrations.map(({ name, sha256 }) => ({ name, sha256 })),
    };
    assert.deepEqual(validateMigrationSet(migrations, lock), migrations);
    assert.throws(
      () => validateMigrationSet([{ ...migrations[0], sha256: "edited" }, migrations[1]], lock),
      /changed after being locked/,
    );
  });

  it("normalizes legacy IF NOT EXISTS DDL before guarded adoption", () => {
    assert.equal(
      normalizeCreateSql("CREATE TABLE IF NOT EXISTS `user` ( `id` text PRIMARY KEY );"),
      normalizeCreateSql("CREATE TABLE `user` (`id` text PRIMARY KEY);"),
    );
    assert.deepEqual(
      extractCreatedObjects(migrations[0]).map(({ type, name }) => ({ type, name })),
      [
        { type: "table", name: "user" },
        { type: "index", name: "user_id" },
      ],
    );
  });

  it("parses Wrangler JSON even when a package-manager prefix is present", () => {
    assert.deepEqual(parseWranglerJson('Progress: resolved packages\n[{"results":[]}]\n'), [
      { results: [] },
    ]);
  });

  it("resolves the exact production database ID for the temporary Wrangler config", () => {
    assert.equal(
      findDatabaseId([
        { name: "another-db", uuid: "db-1" },
        { name: "partyround-db", uuid: "db-2" },
      ]),
      "db-2",
    );
    assert.throws(() => findDatabaseId([], "missing-db"), /Provision the database once/);
  });

  it("baselines only a complete, ordered, exact legacy schema", () => {
    const schemaRows = migrations.flatMap((migration) =>
      extractCreatedObjects(migration).map((object) => ({
        type: object.type,
        name: object.name,
        sql: object.sql,
      })),
    );
    assert.deepEqual(findLegacyBaseline(migrations, schemaRows), [
      "0000_initial.sql",
      "0001_questions.sql",
    ]);
    assert.throws(() => findLegacyBaseline(migrations, schemaRows.slice(1)), /only partially/);
    assert.throws(
      () =>
        findLegacyBaseline(migrations, [{ ...schemaRows[0], sql: "CREATE TABLE user (bad int);" }]),
      /does not match/,
    );
  });

  it("populates applied_at when adopting an existing Wrangler ledger", () => {
    const database = new DatabaseSync(":memory:");
    try {
      database.exec(
        "CREATE TABLE d1_migrations (" +
          "id INTEGER PRIMARY KEY AUTOINCREMENT, " +
          "name TEXT UNIQUE, " +
          "applied_at TIMESTAMP NOT NULL);",
      );
      database.exec(buildLegacyLedgerStatements(["0000_initial.sql"]).join("\n"));

      const row = database
        .prepare("SELECT name, applied_at FROM d1_migrations WHERE name = ?;")
        .get("0000_initial.sql");
      assert.equal(row.name, "0000_initial.sql");
      assert.ok(row.applied_at);
    } finally {
      database.close();
    }
  });
});

describe("production smoke response", () => {
  it("requires a healthy page and deployed security headers", () => {
    const response = new Response("ok", {
      status: 200,
      headers: {
        "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
        "referrer-policy": "strict-origin-when-cross-origin",
        "permissions-policy": "camera=(), microphone=()",
        "x-content-type-options": "nosniff",
        "strict-transport-security": "max-age=31536000",
      },
    });
    assert.doesNotThrow(() => validateSmokeResponse(response));
    assert.throws(() => validateSmokeResponse(new Response(null, { status: 503 })), /HTTP 503/);
  });
});
