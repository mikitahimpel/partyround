import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: [
    "./src/schema/player.ts",
    "./src/schema/game.ts",
    "./src/schema/role.ts",
    "./src/schema/quiz.ts",
  ],
  out: "./src/migrations/do",
  dialect: "sqlite",
});
