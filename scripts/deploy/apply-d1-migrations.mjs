import { execFile, spawn } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { readValidatedMigrations } from "./validate-d1-migrations.mjs";

const execFileAsync = promisify(execFile);
const DATABASE_NAME = "partyround-db";
const WRANGLER_VERSION = "4.107.1";
const MIGRATIONS_TABLE = "d1_migrations";
const REPAIRED_MIGRATIONS_TABLE = `${MIGRATIONS_TABLE}_partyround_repair`;

const wranglerArguments = (arguments_) => ["dlx", `wrangler@${WRANGLER_VERSION}`, ...arguments_];

const runWrangler = (arguments_, options = {}) =>
  new Promise((resolvePromise, reject) => {
    const child = spawn("pnpm", wranglerArguments(arguments_), {
      stdio: "inherit",
      ...options,
      env: { ...process.env, CI: "true", ...options.env },
    });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) {
        resolvePromise();
      } else {
        reject(
          new Error(`Wrangler exited ${signal ? `after signal ${signal}` : `with code ${code}`}.`),
        );
      }
    });
  });

const runWranglerJson = async (arguments_) => {
  const { stdout } = await execFileAsync("pnpm", wranglerArguments(arguments_), {
    env: { ...process.env, CI: "true" },
    maxBuffer: 10 * 1024 * 1024,
  });
  return parseWranglerJson(stdout);
};

const queryD1 = async (sql) => {
  const batches = await runWranglerJson([
    "d1",
    "execute",
    DATABASE_NAME,
    "--remote",
    "--json",
    "--command",
    sql,
  ]);
  return (Array.isArray(batches) ? batches : [batches]).flatMap(
    (batch) => batch?.results ?? batch?.result?.results ?? [],
  );
};

export const parseWranglerJson = (output) => {
  try {
    return JSON.parse(output);
  } catch {
    const arrayStart = output.indexOf("[");
    const objectStart = output.indexOf("{");
    const starts = [arrayStart, objectStart].filter((index) => index >= 0);
    const start = starts.length > 0 ? Math.min(...starts) : -1;
    const end = Math.max(output.lastIndexOf("]"), output.lastIndexOf("}"));
    if (start < 0 || end < start) {
      throw new Error("Wrangler did not return JSON output.");
    }
    return JSON.parse(output.slice(start, end + 1));
  }
};

export const findDatabaseId = (payload, databaseName = DATABASE_NAME) => {
  const databases = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.result)
      ? payload.result
      : Array.isArray(payload?.databases)
        ? payload.databases
        : [];
  const database = databases.find((candidate) => candidate?.name === databaseName);
  const id = database?.uuid ?? database?.id;
  if (typeof id !== "string" || id.length === 0) {
    throw new Error(
      `D1 database ${databaseName} was not found. Provision the database once before using the migrate-first production workflow.`,
    );
  }
  return id;
};

const getDatabaseId = async () => findDatabaseId(await runWranglerJson(["d1", "list", "--json"]));

export const normalizeCreateSql = (sql) =>
  sql
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ")
    .replace(/\bif\s+not\s+exists\b/gi, " ")
    .replace(/[\x60"]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\s*([(),;])\s*/g, "$1")
    .replace(/;$/, "")
    .trim();

export const extractCreatedObjects = (migration) => {
  const objects = [];
  const expression =
    /CREATE\s+(UNIQUE\s+)?(TABLE|INDEX)\s+(?:IF\s+NOT\s+EXISTS\s+)?[\x60"]?([a-zA-Z0-9_]+)[\x60"]?[\s\S]*?;/gi;

  for (const match of migration.contents.matchAll(expression)) {
    objects.push({
      name: match[3],
      type: match[2].toLowerCase(),
      sql: normalizeCreateSql(match[0]),
      migration: migration.name,
    });
  }

  return objects;
};

export const findLegacyBaseline = (migrations, schemaRows, appliedNames = []) => {
  const schema = new Map(
    schemaRows
      .filter((row) => row.name !== MIGRATIONS_TABLE)
      .map((row) => [`${row.type}:${row.name}`, normalizeCreateSql(row.sql ?? "")]),
  );
  const applied = new Set(appliedNames);
  const knownNames = new Set(migrations.map((migration) => migration.name));
  const unknownApplied = appliedNames.filter((name) => !knownNames.has(name));
  if (unknownApplied.length > 0) {
    throw new Error(`D1 ledger contains unknown migrations: ${unknownApplied.join(", ")}.`);
  }

  const baseline = [];
  let reachedUnappliedSchema = false;

  for (const migration of migrations) {
    const objects = extractCreatedObjects(migration);
    if (objects.length === 0) {
      reachedUnappliedSchema = reachedUnappliedSchema || !applied.has(migration.name);
      continue;
    }

    const present = objects.filter((object) => schema.has(`${object.type}:${object.name}`));
    // An applied migration's tables may since have been altered by a later one (SQLite rewrites
    // the stored CREATE on ALTER TABLE), so only unrecorded schema is compared to its CREATE.
    const unrecorded = applied.has(migration.name) ? [] : present;
    for (const object of unrecorded) {
      const actualSql = schema.get(`${object.type}:${object.name}`);
      if (actualSql !== object.sql) {
        throw new Error(
          `Existing D1 ${object.type} ${object.name} does not match ${migration.name}; refusing to baseline it.`,
        );
      }
    }

    if (present.length > 0 && present.length !== objects.length) {
      const missing = objects
        .filter((object) => !schema.has(`${object.type}:${object.name}`))
        .map((object) => object.name);
      throw new Error(
        `D1 schema is only partially at ${migration.name}; missing: ${missing.join(", ")}.`,
      );
    }

    if (applied.has(migration.name)) {
      if (present.length !== objects.length) {
        throw new Error(
          `D1 ledger marks ${migration.name} applied, but its expected tables or indexes are missing.`,
        );
      }
      if (reachedUnappliedSchema) {
        throw new Error(`D1 ledger is out of order at ${migration.name}.`);
      }
      continue;
    }

    if (present.length === objects.length) {
      if (reachedUnappliedSchema) {
        throw new Error(`D1 schema is out of order at ${migration.name}.`);
      }
      baseline.push(migration.name);
    } else {
      reachedUnappliedSchema = true;
    }
  }

  return baseline;
};

const quoteSqlString = (value) => `'${value.replaceAll("'", "''")}'`;

const createLedgerTableStatement = (tableName, ifNotExists = false) =>
  `CREATE TABLE ${ifNotExists ? "IF NOT EXISTS " : ""}${tableName} (` +
  "id INTEGER PRIMARY KEY AUTOINCREMENT, " +
  "name TEXT UNIQUE, " +
  "applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL);";

export const buildLegacyLedgerStatements = (baseline) => [
  createLedgerTableStatement(MIGRATIONS_TABLE, true),
  ...baseline.map(
    (name) =>
      `INSERT INTO ${MIGRATIONS_TABLE} (name, applied_at) ` +
      `VALUES (${quoteSqlString(name)}, CURRENT_TIMESTAMP);`,
  ),
];

export const ledgerNeedsAppliedAtDefault = (columns) => {
  const columnNames = new Set(columns.map((column) => column.name));
  const missing = ["id", "name", "applied_at"].filter((name) => !columnNames.has(name));
  if (missing.length > 0) {
    throw new Error(`D1 migration ledger is missing required columns: ${missing.join(", ")}.`);
  }
  const appliedAt = columns.find((column) => column.name === "applied_at");
  return appliedAt.dflt_value == null || String(appliedAt.dflt_value).trim() === "";
};

export const buildLedgerDefaultRepairStatements = () => [
  `DROP TABLE IF EXISTS ${REPAIRED_MIGRATIONS_TABLE};`,
  createLedgerTableStatement(REPAIRED_MIGRATIONS_TABLE),
  `INSERT INTO ${REPAIRED_MIGRATIONS_TABLE} (id, name, applied_at) ` +
    `SELECT id, name, COALESCE(applied_at, CURRENT_TIMESTAMP) FROM ${MIGRATIONS_TABLE};`,
  `DROP TABLE ${MIGRATIONS_TABLE};`,
  `ALTER TABLE ${REPAIRED_MIGRATIONS_TABLE} RENAME TO ${MIGRATIONS_TABLE};`,
];

const ensureLegacySchemaIsTracked = async (migrations) => {
  const schemaRows = await queryD1(
    "SELECT name, type, sql FROM sqlite_master WHERE type IN ('table', 'index') ORDER BY name;",
  );
  const hasLedger = schemaRows.some((row) => row.type === "table" && row.name === MIGRATIONS_TABLE);
  const ledgerColumns = hasLedger ? await queryD1(`PRAGMA table_info(${MIGRATIONS_TABLE});`) : [];
  const repairLedgerDefault = hasLedger && ledgerNeedsAppliedAtDefault(ledgerColumns);
  const appliedRows = hasLedger
    ? await queryD1(`SELECT name FROM ${MIGRATIONS_TABLE} ORDER BY id;`)
    : [];
  const baseline = findLegacyBaseline(
    migrations,
    schemaRows,
    appliedRows.map((row) => row.name),
  );

  if (baseline.length === 0 && !repairLedgerDefault) return;

  if (repairLedgerDefault) {
    console.warn("Repairing the legacy D1 migration ledger to restore the applied_at default.");
  }
  if (baseline.length > 0) {
    console.warn(
      `Adopting verified legacy D1 schema into Wrangler's migration ledger: ${baseline.join(", ")}`,
    );
  }
  const statements = [
    ...(repairLedgerDefault ? buildLedgerDefaultRepairStatements() : []),
    ...(baseline.length > 0 ? buildLegacyLedgerStatements(baseline) : []),
  ];
  await runWrangler([
    "d1",
    "execute",
    DATABASE_NAME,
    "--remote",
    "--command",
    statements.join("\n"),
  ]);
};

const verifyLedger = async (migrations) => {
  const rows = await queryD1(`SELECT name FROM ${MIGRATIONS_TABLE} ORDER BY id;`);
  const actual = rows.map((row) => row.name);
  const expected = migrations.map((migration) => migration.name);
  if (actual.length !== expected.length || actual.some((name, index) => name !== expected[index])) {
    throw new Error(
      `D1 migration ledger mismatch. Expected [${expected.join(", ")}], received [${actual.join(", ")}].`,
    );
  }
};

const main = async () => {
  const migrations = await readValidatedMigrations();
  const databaseId = await getDatabaseId();
  await ensureLegacySchemaIsTracked(migrations);

  const stagingDirectory = await mkdtemp(join(tmpdir(), "partyround-d1-migrations-"));
  try {
    const directory = join(stagingDirectory, "migrations");
    await mkdir(directory);
    await Promise.all(
      migrations.map((migration) =>
        writeFile(join(directory, migration.name), migration.contents, "utf8"),
      ),
    );
    await writeFile(
      join(stagingDirectory, "wrangler.jsonc"),
      `${JSON.stringify(
        {
          name: "partyround-d1-migrator",
          compatibility_date: "2026-07-09",
          d1_databases: [
            {
              binding: "DB",
              database_name: DATABASE_NAME,
              database_id: databaseId,
              migrations_dir: "migrations",
            },
          ],
        },
        null,
        2,
      )}\n`,
      "utf8",
    );

    await runWrangler(["d1", "migrations", "apply", DATABASE_NAME, "--remote"], {
      cwd: stagingDirectory,
    });
    await verifyLedger(migrations);
    process.stdout.write(
      `D1 schema is current at ${migrations.at(-1)?.name ?? "an empty migration set"}.\n`,
    );
  } finally {
    await rm(stagingDirectory, { recursive: true, force: true });
  }
};

if (process.argv[1]?.endsWith("apply-d1-migrations.mjs")) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
