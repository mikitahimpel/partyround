import { okAsync, ResultAsync } from "neverthrow";
import { protectedProcedure } from "../../infra/orpc";
import {
  buildCreatePlayer,
  buildUpdatePlayerStatus,
  buildGetAllPlayers,
} from "../player";
import { buildCreateGame } from "../game";

export const connectionRouter = protectedProcedure.router({
  connect: protectedProcedure.handler(async ({ context }) => {
    context.logger.info("Connect");
    await context.db.transaction((tx) =>
      buildGetAllPlayers({ ...context, db: tx })()
        .andThen((players) => {
          const userId = context.user.id;
          if (players.some((player) => player.userId === userId)) {
            return buildUpdatePlayerStatus(context)({
              userId: context.user.id,
              status: "not ready",
            }).andTee((player) => {
              context.reactiveEndpointsHandler.publish(
                "player-updated",
                player,
              );
            });
          }
          const isFirst = players.length === 0;
          return ResultAsync.combine([
            buildCreatePlayer({ ...context, db: tx })({
              userId,
              isAdmin: isFirst,
            }),
            isFirst ? buildCreateGame({ ...context, db: tx })() : okAsync(null),
          ]).andTee(([player]) => {
            context.reactiveEndpointsHandler.publish("player-added", player);
          });
        })
        .andTee(() => context.logger.info("Connection completed")),
    );
  }),
  disconnect: protectedProcedure.handler(({ context }) =>
    buildUpdatePlayerStatus(context)({
      userId: context.user.id,
      status: "disconnected",
    }).andTee((player) => {
      context.reactiveEndpointsHandler.publish("player-updated", player);
      context.logger.info("Disconnection completed");
    }),
  ),
});
