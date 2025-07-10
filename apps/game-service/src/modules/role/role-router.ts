import { z } from "zod/v4";
import { errAsync, okAsync, ResultAsync } from "neverthrow";
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../infra/orpc";
import {
  buildGetAllByRound,
  buildSetupRoleName,
  buildGuessRole,
  buildGetNextUnguessedRolePosition,
  buildGuessRoleBase,
  buildUpdateActiveRole,
} from "./role-service";
import {
  buildGetAllRolesByRound,
  buildUpdateRoleName,
  buildGetUnguessedRolesByRound,
  buildMarkRoleAsGuessed,
  buildGetRoleByUserAndRound,
} from "./role-repo";
import {
  buildGetGame,
  buildGetStartedGame,
  buildUpdateGameStatusRepo,
  buildUpdateGameActiveRoleRepo,
  buildGetGameRepo,
} from "../game";
import { CannotUpdateRoleError, IncorrectRoleGuessError } from "./role-errors";

export const roleRouter = protectedProcedure.router({
  allByRound: protectedProcedure
    .input(z.object({ round: z.number() }))
    .handler(({ context, input }) => {
      const getAllRolesByRound = buildGetAllRolesByRound(context);
      return buildGetAllByRound({ getAllRolesByRound })({
        round: input.round,
        userId: context.user.id,
      }).unwrapOr([]);
    }),
  onUpdated: protectedProcedure.handler(({ context }) =>
    context.reactiveEndpointsHandler.define("role-updated"),
  ),
  onAllUpdated: protectedProcedure.handler(({ context }) =>
    context.reactiveEndpointsHandler.define("all-roles-updated"),
  ),
  setupRoleName: protectedProcedure
    .input(z.object({ name: z.string() }))
    .handler(async ({ context, input }) => {
      const updateRoleName = buildUpdateRoleName(context);
      const getAllRolesByRound = buildGetAllRolesByRound(context);
      const updateGameStatus = buildUpdateGameStatusRepo(context);

      const result = await buildSetupRoleName({
        updateRoleName,
        getAllRolesByRound,
        updateGameStatus,
      })({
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
      const getGameRepo = buildGetGameRepo(context);
      const getGame = buildGetGame({ ...context, getGame: getGameRepo });
      const getStartedGame = buildGetStartedGame({ getGame });
      const getUnguessedRolesByRound = buildGetUnguessedRolesByRound(context);
      const updateGameActiveRole = buildUpdateGameActiveRoleRepo(context);
      const markRoleAsGuessed = buildMarkRoleAsGuessed(context);
      const getRoleByUserAndRound = buildGetRoleByUserAndRound(context);
      const updateGameStatus = buildUpdateGameStatusRepo(context);

      const getNextUnguessedRolePosition = buildGetNextUnguessedRolePosition({
        getUnguessedRolesByRound,
      });
      const guessRoleBase = buildGuessRoleBase({ markRoleAsGuessed });
      const updateActiveRole = buildUpdateActiveRole({
        logger: context.logger,
        getNextUnguessedRolePosition,
        updateGameActiveRole,
        updateGameStatus,
      });
      const guessRole = buildGuessRole({
        guessRoleBase,
        getGame: getStartedGame,
        updateActiveRole,
        getRoleByUserAndRound,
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
