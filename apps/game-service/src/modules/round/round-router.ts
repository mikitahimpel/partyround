import { protectedProcedure } from "../../infra/orpc";
import { buildGetGame, buildUpdateActiveGameRound } from "../game";
import { buildGetAllPlayers } from "../player";
import { buildCreateRole } from "../role/role.service";
import { buildStartRoundWithPlayers, buildStartRound } from "./round-service";

export const roundRouter = protectedProcedure.router({
  start: protectedProcedure.handler(async ({ context }) =>
    context.db.transaction((tx) => {
      const newContext = { ...context, db: tx };
      const getGame = buildGetGame(newContext);
      const updateActiveGameRound = buildUpdateActiveGameRound(newContext);
      const getAllPlayers = buildGetAllPlayers(newContext);
      const createRole = buildCreateRole(newContext);
      const startRoundWithPlayers = buildStartRoundWithPlayers({
        ...newContext,
        getGame,
        updateActiveGameRound,
        createRole,
      });
      return buildStartRound({
        ...newContext,
        getAllPlayers,
        startRoundWithPlayers,
      })().unwrapOr(null);
    }),
  ),
});
