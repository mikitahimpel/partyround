import { publicProcedure } from "./common/orpc";
import { connectionRouter } from "./modules/connection";
import { gameRouter } from "./modules/game";
import { playerRouter } from "./modules/player";

export const appRouter = publicProcedure.router({
  connection: connectionRouter,
  game: gameRouter,
  player: playerRouter,
});

export type AppRouter = typeof appRouter;
