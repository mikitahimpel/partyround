import { Effect } from "effect"
import { GameService } from "../services/game-service.js"
import { PlayerService } from "../services/player-service.js"

/**
 * Returns the full room state for initial TanStack DB hydration.
 */
export const getInitialState = Effect.gen(function* () {
  const gameSvc = yield* GameService
  const playerSvc = yield* PlayerService

  const game = yield* gameSvc.get().pipe(Effect.catchAll(() => Effect.succeed(null)))
  const players = yield* playerSvc.getAll()

  return {
    game,
    players,
  }
})
