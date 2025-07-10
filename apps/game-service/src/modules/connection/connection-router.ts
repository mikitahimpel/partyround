import { ResultAsync, ok, err } from "neverthrow";
import { protectedProcedure } from "../../infra/orpc";
import {
  buildCreatePlayer,
  buildUpdatePlayerStatus,
  buildGetAllPlayers,
} from "../player";
import {
  buildCreateGame,
  buildCreateGameRepo,
  buildGetGame,
  buildGetGameRepo,
} from "../game";
import { ConnectionNotAllowedError } from "./connection-errors";

export const connectionRouter = protectedProcedure.router({
  // TODO: rework to transaction but it has some bugs https://github.com/drizzle-team/drizzle-orm/issues/2275
  connect: protectedProcedure.handler(async ({ context }) => {
    context.logger.info("Connect");
    const getGameRepo = buildGetGameRepo(context);
    const createGameRepo = buildCreateGameRepo(context);

    const result = await buildGetAllPlayers({ ...context })()
      .andThen((players) => {
        const userId = context.user.id;
        if (players.some((player) => player.userId === userId)) {
          return buildUpdatePlayerStatus(context)({
            userId,
            status: "not ready",
          }).andTee((player) => {
            context.reactiveEndpointsHandler.publish("player-updated", player);
          });
        }
        const isFirst = players.length === 0;

        if (!isFirst) {
          return buildGetGame({ ...context, getGame: getGameRepo })()
            .andThen((game) => {
              if (game.status !== "waiting") {
                context.logger.info("Game is not in waiting status to connect");
                return err(new ConnectionNotAllowedError());
              }

              return ok(game);
            })
            .andThen(() =>
              buildCreatePlayer({ ...context })({
                userId,
                isAdmin: false,
              }).andTee((player) => {
                context.reactiveEndpointsHandler.publish(
                  "player-added",
                  player,
                );
              }),
            );
        }
        return ResultAsync.combine([
          buildCreatePlayer({ ...context })({
            userId,
            isAdmin: true,
          }),
          buildCreateGame({ ...context, createGame: createGameRepo })(),
        ]).andTee(([player]) => {
          context.reactiveEndpointsHandler.publish("player-added", player);
        });
      })
      .andTee(() => context.logger.info("Connection completed"));
    if (result.isErr()) {
      throw result.error;
    }
    return result.value;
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
