import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export type DatabaseDeps = {
  db: D1Database;
};

export const buildDatabase = ({ db }: DatabaseDeps) => drizzle(db, { schema });

export type Database = ReturnType<typeof buildDatabase>;
