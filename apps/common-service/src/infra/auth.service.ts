import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import type { Database } from "./db/db.service";
import { schema } from "./db";

type AuthDeps = {
  db: Database;
};

export const buildAuthClient = ({ db }: AuthDeps) =>
  betterAuth({
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema: schema,
    }),
    emailAndPassword: {
      enabled: true,
    },
    onAPIError: {
      onError: (error) => {
        console.error(error);
      },
    },
    plugins: [bearer()],
  });
