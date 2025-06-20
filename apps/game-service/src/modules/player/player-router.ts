import { z } from "zod/v4";
import { protectedProcedure } from "../../infra/orpc";
import { buildGetAllPlayers, buildUpdatePlayerStatus } from "./player-service";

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
  changeStatus: protectedProcedure
    .input(
      z.object({
        status: z.union([z.literal("not ready"), z.literal("ready")]),
      }),
    )
    .handler(async ({ context, input }) => {
      context.logger.info("Change player status", {
        userId: context.user.id,
        status: input.status,
      });
      const player = await buildUpdatePlayerStatus(context)({
        userId: context.user.id,
        status: input.status,
      });
      context.reactiveEndpointsHandler.publish("player-updated", player);
    }),
});
