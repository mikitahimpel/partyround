import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../infra/orpc";
import {
  buildStartGame,
  buildGetGame,
  buildUpdateActiveGameRound,
} from "./game-service";
import { buildGetAllPlayers } from "../player";
import { buildStartRoundWithPlayers } from "../round";
import { buildCreateRole } from "../role";

export const gameRouter = protectedProcedure.router({
  value: protectedProcedure.handler(async ({ context }) => {
    const result = await buildGetGame(context)();

    if (result.isErr()) {
      throw new ORPCError("NOT_FOUND");
    }

    return result.value;
  }),
  onUpdated: protectedProcedure.handler(({ context }) =>
    context.reactiveEndpointsHandler.define("game-updated"),
  ),
  start: protectedProcedure.handler(async ({ context }) =>
    context.db.transaction((tx) => {
      const newContext = { ...context, db: tx };
      const getGame = buildGetGame(newContext);
      const updateActiveGameRound = buildUpdateActiveGameRound(newContext);
      const createRole = buildCreateRole(newContext);
      const startRound = buildStartRoundWithPlayers({
        ...newContext,
        getGame,
        updateActiveGameRound,
        createRole,
      });
      return buildStartGame({
        ...context,
        getAllPlayers: buildGetAllPlayers(context),
        startRound,
        db: tx,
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
