import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../infra/orpc";
import { buildStartGame, buildGetGame } from "./game-service";
import {
  buildGetGameRepo,
  buildGetPlayerByUserIdRepo,
  buildUpdateGameStatusRepo,
} from "./game-repo";
import { buildGetAllPlayers } from "../player";
import { buildCreateRole } from "../role";
import {
  buildStartRoundWithPlayers,
  buildUpdateActiveRoundAndStatusRepo,
} from "../round";

export const gameRouter = protectedProcedure.router({
  value: protectedProcedure.handler(async ({ context }) => {
    const getGameRepo = buildGetGameRepo(context);
    const result = await buildGetGame({
      getGame: getGameRepo,
      logger: context.logger,
    })();

    if (result.isErr()) {
      throw new ORPCError("NOT_FOUND");
    }

    return result.value;
  }),
  onUpdated: protectedProcedure.handler(({ context }) =>
    context.reactiveEndpointsHandler.define("game-updated"),
  ),
  start: protectedProcedure.handler(async ({ context }) =>
    context.db.transaction(async (tx) => {
      const newContext = { ...context, db: tx };
      const getGameRepo = buildGetGameRepo(newContext);
      const getPlayerByUserId = buildGetPlayerByUserIdRepo(newContext);
      const updateGameStatus = buildUpdateGameStatusRepo(newContext);
      const updateActiveRoundAndStatusRepo =
        buildUpdateActiveRoundAndStatusRepo(newContext);
      const createRole = buildCreateRole(newContext);
      const getGame = buildGetGame({
        getGame: getGameRepo,
        logger: context.logger,
      });
      const startRound = buildStartRoundWithPlayers({
        ...newContext,
        getGame,
        updateActiveRoundAndStatus: updateActiveRoundAndStatusRepo,
        createRole,
      });

      return buildStartGame({
        getPlayerByUserId,
        updateGameStatus,
        logger: context.logger,
        getAllPlayers: buildGetAllPlayers(context),
        startRound,
      })({ userId: context.user.id })
        .andTee(({ roles }) =>
          context.reactiveEndpointsHandler.publish("all-roles-updated", roles),
        )
        .andTee(({ game }) =>
          context.reactiveEndpointsHandler.publish("game-updated", game),
        )
        .map(() => null);
    }),
  ),
});
