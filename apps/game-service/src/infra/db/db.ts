import { drizzle } from "drizzle-orm/durable-sqlite";
import * as schema from "./schema";

export type DatabaseDeps = {
  storage: DurableObjectStorage;
};

export const buildDatabase = ({ storage }: DatabaseDeps) =>
  drizzle(storage, { schema });

export type CoreDatabase = ReturnType<typeof buildDatabase>;

export type Database = Omit<CoreDatabase, "transaction" | "$client">;
