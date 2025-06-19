import { z } from "zod";
import { protectedProcedure } from "../../infra/orpc";
import { buildGetUsersByIds } from "./user-service";

export const userRouter = protectedProcedure.router({
  all: protectedProcedure
    .input(
      z.object({
        ids: z.array(z.string()),
      }),
    )
    .handler(async ({ context, input }) => {
      return buildGetUsersByIds(context)(input.ids);
    }),
});
