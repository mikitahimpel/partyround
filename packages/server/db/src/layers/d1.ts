import { D1Client } from "@effect/sql-d1";
import { layer as drizzleSqliteLayer } from "@effect/sql-drizzle/Sqlite";
import * as Layer from "effect/Layer";
import type { D1Database } from "@cloudflare/workers-types";

/**
 * Creates a D1 database layer for the main Worker.
 * Provides both D1Client and SqliteDrizzle (Drizzle ORM) from a D1 binding.
 */
export const makeD1Layer = (db: D1Database) =>
  drizzleSqliteLayer.pipe(Layer.provide(D1Client.layer({ db })));
