import { os } from "@orpc/server";
import type * as Party from "partykit/server";
import { Logger } from "../core/infra";
import { ReactiveEndpointsHandler } from "./reactive-endpoint";
import { Game, Player } from "../core/domain";

type Context = {
  userId: string;
  storage: Party.Storage;
  logger: Logger;
  reactiveEndpointsHandler: ReactiveEndpointsHandler<AppReactiveEndpoints>;
};

export type AppReactiveEndpoints = {
  "game-updated": Game;
  "player-added": Player;
  "player-updated": Player;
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
