import { z } from "zod/v4";
import { protectedProcedure } from "../../infra/orpc";
import {
  buildGetAllByRound,
  buildSetupRoleName,
  buildGuessRole,
  buildGetNextUnguessedRolePosition,
} from "./role-service";
import { buildGetGame, buildGetStartedGame } from "../game";
import { ok } from "neverthrow";

export const roleRouter = protectedProcedure.router({
  allByRound: protectedProcedure
    .input(z.object({ round: z.number() }))
    .handler(({ context, input }) =>
      buildGetAllByRound(context)({
        round: input.round,
        userId: context.user.id,
      }).unwrapOr([]),
    ),
  onUpdated: protectedProcedure.handler(({ context }) =>
    context.reactiveEndpointsHandler.define("role-updated"),
  ),
  onAllUpdated: protectedProcedure.handler(({ context }) =>
    context.reactiveEndpointsHandler.define("all-roles-updated"),
  ),
  setupRoleName: protectedProcedure
    .input(z.object({ name: z.string() }))
    .handler(({ context, input }) =>
      buildSetupRoleName(context)({
        name: input.name,
        userId: context.user.id,
      })
        .andTee((role) =>
          context.reactiveEndpointsHandler.publish("role-updated", role),
        )
        .andTee((role) => {
          // Check if all roles have names and notify about game start
          return buildGetAllByRound(context)({
            round: role.round,
            userId: context.user.id,
          }).andThen((roles) => {
            const allRolesHaveNames =
              roles.length > 0 && roles.every((r) => r.name);
            if (allRolesHaveNames) {
              // Get current game state and update it
              return buildGetGame(context)().andThen((game) => {
                const updatedGame = { ...game, status: "playing" as const };
                context.reactiveEndpointsHandler.publish(
                  "game-updated",
                  updatedGame,
                );
                return ok(role);
              });
            }
            return ok(role);
          });
        })
        .unwrapOr(null),
    ),
  guessRole: protectedProcedure
    .input(z.object({ guess: z.string() }))
    .handler(async ({ context, input }) => {
      const getGame = buildGetGame(context);
      const getStartedGame = buildGetStartedGame({ getGame });
      const getNextUnguessedRolePosition =
        buildGetNextUnguessedRolePosition(context);
      const guessRole = buildGuessRole({
        db: context.db,
        getNextUnguessedRolePosition,
        getGame: getStartedGame,
      });
      return guessRole({
        guess: input.guess,
        userId: context.user.id,
      })
        .andTee(({ game, role }) => {
          context.reactiveEndpointsHandler.publish("game-updated", game);
          if (role) {
            context.reactiveEndpointsHandler.publish("role-updated", role);
          }
        })
        .unwrapOr(null);
    }),
});
