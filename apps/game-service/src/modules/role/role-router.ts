import { z } from "zod/v4";
import { protectedProcedure } from "../../infra/orpc";
import {
  buildGetAllByRound,
  buildSetupRoleName,
  buildGuessRole,
  buildGetNextUnguessedRolePosition,
  buildGuessRoleBase,
  buildUpdateActiveRole,
} from "./role-service";
import { buildGetGame, buildGetStartedGame } from "../game";
import { ORPCError } from "@orpc/server";
import { CannotUpdateRoleError, IncorrectRoleGuessError } from "./role-errors";
import { errAsync, okAsync, ResultAsync } from "neverthrow";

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
    .handler(async ({ context, input }) => {
      const result = await buildSetupRoleName(context)({
        name: input.name,
        userId: context.user.id,
      }).andTee((result) => {
        const { role } = result;

        if ("game" in result && result.game) {
          context.reactiveEndpointsHandler.publish("game-updated", result.game);
        }

        context.reactiveEndpointsHandler.publish("role-updated", role);
      });
      if (result.isErr()) {
        if (result.error instanceof CannotUpdateRoleError) {
          throw new ORPCError("NOT_FOUND");
        }

        throw new ORPCError("INTERNAL_SERVER_ERROR");
      }

      return result.value;
    }),
  guessRole: protectedProcedure
    .input(z.object({ guess: z.string() }))
    .handler(async ({ context, input }) => {
      const getGame = buildGetGame(context);
      const getStartedGame = buildGetStartedGame({ getGame });
      const getNextUnguessedRolePosition =
        buildGetNextUnguessedRolePosition(context);
      const guessRoleBase = buildGuessRoleBase(context);
      const updateActiveRole = buildUpdateActiveRole({
        ...context,
        getNextUnguessedRolePosition,
      });
      const guessRole = buildGuessRole({
        db: context.db,
        guessRoleBase,
        getGame: getStartedGame,
        logger: context.logger,
        updateActiveRole,
      });
      const guessRoleResult = await guessRole({
        guess: input.guess,
        userId: context.user.id,
      })
        .andTee(({ gameResult, roleResult }) => {
          gameResult.andTee((game) =>
            context.reactiveEndpointsHandler.publish("game-updated", game),
          );
          roleResult.andTee((role) =>
            context.reactiveEndpointsHandler.publish("role-updated", role),
          );
        })
        .andThen(({ gameResult, roleResult }) =>
          ResultAsync.combine([
            gameResult,
            roleResult.orElse((error) =>
              error instanceof IncorrectRoleGuessError
                ? okAsync(null)
                : errAsync(error),
            ),
          ]).map(([game, role]) => ({ game, role })),
        );
      if (guessRoleResult.isErr()) {
        context.logger.error("Guess role error", {
          error: guessRoleResult.error.message,
        });

        throw new ORPCError("INTERNAL_SERVER_ERROR");
      }

      return {
        game: guessRoleResult.value.game,
        role: guessRoleResult.value.role,
      };
    }),
});
