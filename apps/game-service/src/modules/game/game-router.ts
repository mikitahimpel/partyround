import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../infra/orpc";
import { buildStartGame, buildGetGame } from "./game-service";
import { buildGetAllPlayers } from "../player";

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
    context.db.transaction((tx) =>
      buildStartGame({
        ...context,
        getAllPlayers: buildGetAllPlayers(context),
        db: tx,
      })({ userId: context.user.id }).andTee((game) =>
        context.reactiveEndpointsHandler.publish("game-updated", game),
      ).map(() => null),
    ),
  ),
});
