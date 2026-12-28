import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import { Context, Effect, Layer, Schema } from "effect";

export type SqliteDatabase = BaseSQLiteDatabase<"async", unknown>;

export class DatabaseError extends Schema.TaggedError<DatabaseError>()("DatabaseError", {
  message: Schema.String,
}) {}

const toDatabaseError = (cause: unknown) => new DatabaseError({ message: String(cause) });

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
}
