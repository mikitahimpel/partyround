import { protectedProcedure } from "../../common/orpc";
import { createGetAllPlayers } from "./player.service";

export const playerRouter = protectedProcedure.router({
  all: protectedProcedure.handler(async function* ({ context, signal }) {
    yield await createGetAllPlayers(context)();
    for await (const _ of context.eventPublisher.subscribe("players-updated", {
      signal,
      maxBufferedEvents: 1,
    })) {
      yield await createGetAllPlayers(context)();
    }
  }),
});
