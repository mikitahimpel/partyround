import { protectedProcedure } from "../../common/orpc";
import {
  createCreatePlayer,
  createUpdatePlayerStatus,
  createGetAllPlayers,
} from "../player";
import { createCreateGame } from "../game";

export const connectionRouter = protectedProcedure.router({
  connect: protectedProcedure.handler(async ({ context }) => {
    context.logger.info("Connect");
    await context.storage.transaction(async (tx) => {
      const players = await createGetAllPlayers({ ...context, storage: tx })();
      const isFirst = players.length === 0;
      const userId = context.user.id;
      if (players.some((player) => player.userId === userId)) {
        const player = await createUpdatePlayerStatus(context)({
          userId: context.user.id,
          status: "connected",
        });
        context.reactiveEndpointsHandler.publish("player-updated", player);
        return;
      }
      const [player] = await Promise.all([
        createCreatePlayer({ ...context, storage: tx })({
          userId,
          isAdmin: isFirst,
        }),
        isFirst
          ? createCreateGame({ ...context, storage: tx })()
          : Promise.resolve(),
      ]);
      context.reactiveEndpointsHandler.publish("player-added", player);
    });
    context.logger.info("Connection completed");
  }),
  disconnect: protectedProcedure.handler(async ({ context }) => {
    const player = await createUpdatePlayerStatus(context)({
      userId: context.user.id,
      status: "disconnected",
    });
    context.reactiveEndpointsHandler.publish("player-updated", player);
    context.logger.info("Disconnection completed");
  }),
});
