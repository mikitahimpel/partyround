import { Effect } from "effect";
import { GameService } from "./game-service";
import { PlayerService } from "./player-service";

export const getInitialState = Effect.gen(function* () {
  const gameService = yield* GameService;
  const playerService = yield* PlayerService;

  const game = yield* gameService.get().pipe(Effect.catchAll(() => Effect.succeed(null)));
  const players = yield* playerService.getAll();

  return { game, players };
});
