import { protectedProcedure } from "../../common/orpc";
import { createStartGame, createGetGame } from "./game.service";

export const gameRouter = protectedProcedure.router({
  value: protectedProcedure.handler(async function* ({ context, signal }) {
    for await (const _ of context.eventPublisher.subscribe("game-updated", {
      signal,
    })) {
      yield await createGetGame(context)();
    }
  }),
  start: protectedProcedure.handler(async function ({ context }) {
    await createStartGame(context)({ playerId: 123 });
    context.eventPublisher.publish("game-updated", {});
  }),
});
