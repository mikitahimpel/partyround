import { protectedProcedure } from "../../infra/orpc";
import { buildGetGame, buildGetGameRepo } from "../game";
import { buildGetAllPlayers } from "../player";
import { buildCreateRole } from "../role";
import { buildStartRoundWithPlayers, buildStartRound } from "./round-service";
import { buildUpdateActiveRoundAndStatusRepo } from "./round-repo";

export const roundRouter = protectedProcedure.router({
  start: protectedProcedure.handler(async ({ context }) =>
    context.db.transaction(async (tx) => {
      const newContext = { ...context, db: tx };
      const getGameRepo = buildGetGameRepo(context);
      const getGame = buildGetGame({ ...context, getGame: getGameRepo });
      const updateActiveRoundAndStatusRepo =
        buildUpdateActiveRoundAndStatusRepo(context);
      const getAllPlayers = buildGetAllPlayers(newContext);
      const createRole = buildCreateRole(newContext);
      const startRoundWithPlayers = buildStartRoundWithPlayers({
        ...newContext,
        getGame,
        updateActiveRoundAndStatus: updateActiveRoundAndStatusRepo,
        createRole,
      });

      const result = await buildStartRound({
        ...newContext,
        getAllPlayers,
        startRoundWithPlayers,
      })();

      return result
        .andTee(({ roles }) =>
          context.reactiveEndpointsHandler.publish("all-roles-updated", roles),
        )
        .andTee(({ game }) =>
          context.reactiveEndpointsHandler.publish("game-updated", game),
        )
        .unwrapOr(null);
    }),
  ),
});
