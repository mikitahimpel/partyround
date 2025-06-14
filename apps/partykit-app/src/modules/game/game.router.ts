import { protectedProcedure } from "../../common/orpc";
import { createStartGame, createGetGame } from "./game.service";

export const gameRouter = protectedProcedure.router({
  value: protectedProcedure.handler(  ({ context })=> createGetGame(context)()),
  onUpdated: protectedProcedure.handler(({ context }) =>
    context.reactiveEndpointsHandler.define("game-updated"),
  ),
  start: protectedProcedure.handler(async ({ context }) => {
    const game = await createStartGame(context)({ playerId: 123 });
    context.reactiveEndpointsHandler.publish("game-updated", game!);
  }),
});
