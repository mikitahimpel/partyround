import { publicProcedure } from "./infra/orpc";
import { gameSessionRouter } from "./modules/game-session";
import { userRouter } from "./modules/user";

export const appRouter = publicProcedure.router({
  gameSession: gameSessionRouter,
  user: userRouter,
});

export type AppRouter = typeof appRouter;
