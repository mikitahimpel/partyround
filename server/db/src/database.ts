import type { D1Database, SqlStorage } from "@cloudflare/workers-types";
import { drizzle as drizzleD1 } from "drizzle-orm/d1";
import { drizzle as drizzleProxy } from "drizzle-orm/sqlite-proxy";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import { Context, Effect, Layer, Schema } from "effect";

export type SqliteDatabase = BaseSQLiteDatabase<"async", unknown>;

type ProxyMethod = "run" | "all" | "values" | "get";

type ProxyResult = { rows: Array<unknown> };

export class DatabaseError extends Schema.TaggedError<DatabaseError>()("DatabaseError", {
  message: Schema.String,
}) {}

const toDatabaseError = (cause: unknown) => new DatabaseError({ message: String(cause) });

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

export class Database extends Context.Service<
  Database,
  {
    readonly use: <A>(
      run: (db: SqliteDatabase) => PromiseLike<A>,
    ) => Effect.Effect<A, DatabaseError>;
    readonly client: SqliteDatabase;
  }
>()("Database") {
  static readonly fromClient = (client: SqliteDatabase) =>
    Layer.succeed(
      Database,
      Database.of({
        client,
        use: (run) =>
          Effect.tryPromise({
            try: async () => run(client),
            catch: toDatabaseError,
          }),
      }),
    );

  static readonly fromD1 = (binding: D1Database) => Database.fromClient(drizzleD1(binding));

  static readonly fromDurableObjectStorage = (storage: SqlStorage) =>
    Database.fromClient(fromStorage(storage));
}
