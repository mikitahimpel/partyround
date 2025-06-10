import { os, EventPublisher } from "@orpc/server";
import type * as Party from "partykit/server";
import { Logger } from "../core/infra";

type Context = {
  userId: string;
  storage: Party.Storage;
  logger: Logger;
  eventPublisher: EventPublisher<AppGlobalEvents>;
};

export type AppGlobalEvents = {
  "game-updated": NonNullable<unknown>;
  "players-updated": NonNullable<unknown>;
};

export const o = os.$context<Context>();

export const publicProcedure = o.use(async ({ next, context, path }) => {
  context.logger.info("Request received", { path });
  const result = await next();
  context.logger.info("Request completed");
  return result;
});

export const protectedProcedure = publicProcedure.use(
  async ({ next, context }) => {
    const result = await next({
      context: {
        user: { id: context.userId },
      },
    });
    return result;
  },
);
