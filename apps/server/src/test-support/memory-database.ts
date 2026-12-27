/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import { Database } from "@partyround/db";

const MIGRATIONS = new URL("../../../../packages/server/db/src/migrations/d1/", import.meta.url);
const STATEMENT_BREAK = "--> statement-breakpoint";

const migrate = (database: DatabaseSync) => {
  const files = readdirSync(MIGRATIONS)
    .filter((name) => name.endsWith(".sql"))
    .sort();
  for (const file of files) {
    const sql = readFileSync(new URL(file, MIGRATIONS), "utf8");
    for (const statement of sql.split(STATEMENT_BREAK)) {
      if (statement.trim().length > 0) database.exec(statement);
    }
  }
};

/** The D1 schema, migrated, on an in-memory node:sqlite database behind the `Database` service. */
export const memoryDatabase = () => {
  const database = new DatabaseSync(":memory:");
  migrate(database);
  const client = drizzle(async (sql, params, method) => {
    const statement = database.prepare(sql);
    const bindings = params as Array<SQLInputValue>;
    if (method === "run") {
      statement.run(...bindings);
      return { rows: [] };
    }
    statement.setReturnArrays(true);
    const rows = statement.all(...bindings) as unknown as Array<Array<unknown>>;
    return { rows: (method === "get" ? rows[0] : rows) as Array<unknown> };
  });
  return Database.fromClient(client);
};
