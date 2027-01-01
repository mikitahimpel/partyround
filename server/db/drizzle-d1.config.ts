import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: [
    "./src/schema/user.ts",
    "./src/schema/room.ts",
    "./src/schema/room-session.ts",
    "./src/schema/used-questions.ts",
    "./src/schema/display-pairing.ts",
    "./src/schema/library.ts",
    "./src/schema/oauth.ts",
    "./src/schema/oauth-usage.ts",
    "./src/schema/images.ts",
  ],
  out: "./src/migrations/d1",
  dialect: "sqlite",
});
