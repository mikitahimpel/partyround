import { z } from "zod/v4";
import { protectedProcedure } from "../../infra/orpc";
import { buildGetAllByRound } from "./role-service";

export const roleRouter = protectedProcedure.router({
  allByRound: protectedProcedure
    .input(z.object({ round: z.number() }))
    .handler(({ context, input }) =>
      buildGetAllByRound(context)({
        round: input.round,
        userId: context.user.id,
      }).unwrapOr([]),
    ),
});
