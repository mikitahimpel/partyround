import { Effect } from "effect"
import { GameService } from "../services/game-service.js"
import { PlayerService } from "../services/player-service.js"

export const getInitialState = Effect.gen(function* () {
  const gameService = yield* GameService
  const playerService = yield* PlayerService

  const game = yield* gameService.get().pipe(Effect.catchAll(() => Effect.succeed(null)))
  const players = yield* playerService.getAll()

  return { game, players }
})
