import { protectedProcedure } from "../../common/orpc";
import { buildGetAllPlayers } from "./player.service";

export const playerRouter = protectedProcedure.router({
  all: protectedProcedure.handler(({ context }) =>
    buildGetAllPlayers(context)(),
  ),
  onAdded: protectedProcedure.handler(({ context }) =>
    context.reactiveEndpointsHandler.define("player-added"),
  ),
  onUpdated: protectedProcedure.handler(({ context }) =>
    context.reactiveEndpointsHandler.define("player-updated"),
  ),
});
