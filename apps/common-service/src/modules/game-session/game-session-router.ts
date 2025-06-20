import { z } from "zod";
import { protectedProcedure } from "../../infra/orpc";
import {
  buildCreateGameSession,
  buildGetGameSessionByConnectionString,
} from "./game-session-service";

export const gameSessionRouter = protectedProcedure.router({
  create: protectedProcedure
    .input(
      z.object({
        name: z.string(),
      }),
    )
    .handler(async ({ context, input }) => {
      return buildCreateGameSession(context)({
        name: input.name,
        userId: context.session.user.id,
      });
    }),
  byConnectionString: protectedProcedure
    .input(
      z.object({
        connectionString: z.string(),
      }),
    )
    .handler(async ({ context, input }) => {
      return buildGetGameSessionByConnectionString(context)(input.connectionString);
    }),
});
