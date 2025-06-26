import { z } from "zod/v4";
import { protectedProcedure } from "../../infra/orpc";
import { buildGetAllByRound, buildSetupRoleName } from "./role-service";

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
      .andTee((role) => context.reactiveEndpointsHandler.publish("role-updated", role))
      .unwrapOr(null),
    ),
});
