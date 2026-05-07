import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: ["./src/schema/user.ts", "./src/schema/room.ts", "./src/schema/question-history.ts"],
  out: "./src/migrations/d1",
  dialect: "sqlite",
});
