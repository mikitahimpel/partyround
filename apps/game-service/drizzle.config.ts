import type { Config } from "drizzle-kit";

export default {
  out: "./drizzle",
  schema: "./src/infra/db/schema.ts",
  dialect: "sqlite",
  driver: "durable-sqlite",
} satisfies Config;
