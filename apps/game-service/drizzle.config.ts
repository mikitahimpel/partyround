import type { Config } from "drizzle-kit";

export default (process.env.LOCAL_DB_PATH
  ? {
      schema: "./src/infra/db/schema.ts",
      dialect: "sqlite",
      dbCredentials: {
        url: process.env.LOCAL_DB_PATH,
      },
    }
  : {
      out: "./drizzle",
      schema: "./src/infra/db/schema.ts",
      dialect: "sqlite",
      driver: "durable-sqlite",
    }) satisfies Config;
