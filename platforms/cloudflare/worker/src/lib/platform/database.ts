import type { D1Database, SqlStorage } from "@cloudflare/workers-types";
import { drizzle as drizzleD1 } from "drizzle-orm/d1";
import { drizzle as drizzleProxy } from "drizzle-orm/sqlite-proxy";
import { Database, type SqliteDatabase } from "@partyround/server-db";

type ProxyMethod = "run" | "all" | "values" | "get";

type ProxyResult = { rows: Array<unknown> };

const runOnStorage = (
  storage: SqlStorage,
  sql: string,
  params: Array<unknown>,
  method: ProxyMethod,
): ProxyResult => {
  const cursor = storage.exec(sql, ...params);
  if (method === "run") {
    cursor.toArray();
    return { rows: [] };
  }
  const rows: Array<unknown> = Array.from(cursor.raw());
  if (method === "get") {
    return { rows: rows[0] as Array<unknown> };
  }
  return { rows };
};

const fromStorage = (storage: SqlStorage): SqliteDatabase =>
  drizzleProxy(async (sql, params, method) => runOnStorage(storage, sql, params, method));

/** The Worker's `DB` binding. */
export const databaseFromD1 = (binding: D1Database) => Database.fromClient(drizzleD1(binding));

/** A Durable Object's own SQLite storage. */
export const databaseFromDurableObjectStorage = (storage: SqlStorage) =>
  Database.fromClient(fromStorage(storage));
