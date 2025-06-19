import { protectedProcedure } from "../../infra/orpc";
import { buildStartGame, buildGetGame } from "./game-service";

export const gameRouter = protectedProcedure.router({
  value: protectedProcedure.handler(({ context }) => buildGetGame(context)()),
  onUpdated: protectedProcedure.handler(({ context }) =>
    context.reactiveEndpointsHandler.define("game-updated"),
  ),
  start: protectedProcedure.handler(async ({ context }) => {
    const game = await context.db.transaction((tx) =>
      buildStartGame({ ...context, db: tx })({ userId: context.user.id }),
    );
    context.reactiveEndpointsHandler.publish("game-updated", game!);
  }),
});
