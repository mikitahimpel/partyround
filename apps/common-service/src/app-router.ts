import { publicProcedure } from "./infra/orpc";
import { gameSessionRouter } from "./modules/game-session";

export const appRouter = publicProcedure.router({
  gameSession: gameSessionRouter,
});

export type AppRouter = typeof appRouter;
