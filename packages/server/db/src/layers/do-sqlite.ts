import { SqliteClient } from "@effect/sql-sqlite-do";
import { layer as drizzleSqliteLayer } from "@effect/sql-drizzle/Sqlite";
import * as Layer from "effect/Layer";
import type { SqlStorage } from "@cloudflare/workers-types";

export const makeDoSqliteLayer = (storage: SqlStorage) =>
  drizzleSqliteLayer.pipe(Layer.provide(SqliteClient.layer({ db: storage })));
