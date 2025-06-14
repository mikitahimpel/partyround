import { protectedProcedure } from "../../common/orpc";
import { buildStartGame, buildGetGame } from "./game.service";

export const gameRouter = protectedProcedure.router({
  value: protectedProcedure.handler(({ context }) => buildGetGame(context)()),
  onUpdated: protectedProcedure.handler(({ context }) =>
    context.reactiveEndpointsHandler.define("game-updated"),
  ),
  start: protectedProcedure.handler(async ({ context }) => {
    const game = await buildStartGame(context)({ playerId: 123 });
    context.reactiveEndpointsHandler.publish("game-updated", game!);
  }),
});
