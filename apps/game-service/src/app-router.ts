import { publicProcedure } from "./infra/orpc";
import { gameRouter } from "./modules/game";
import { playerRouter } from "./modules/player";
import { roleRouter } from "./modules/role";
import { roundRouter } from "./modules/round";

export const appRouter = publicProcedure.router({
  game: gameRouter,
  player: playerRouter,
  role: roleRouter,
  round: roundRouter
});

export type AppRouter = typeof appRouter;
