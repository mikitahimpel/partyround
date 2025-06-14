import { publicProcedure } from "./common/orpc";
import { gameRouter } from "./modules/game";
import { playerRouter } from "./modules/player";

export const appRouter = publicProcedure.router({
  game: gameRouter,
  player: playerRouter,
});

export type AppRouter = typeof appRouter;
