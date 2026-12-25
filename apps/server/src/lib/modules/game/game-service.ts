import { Context, Effect, Layer } from "effect";
import type { Game, GameStatus, StartedGame } from "@partyround/schema";
import { GameNotFoundError, GameNotStartedError } from "./game-errors";
import { GameRepository, type ActiveRoundUpdate } from "./game-repository";

const toStartedGame = (game: Game): StartedGame => ({
  status: game.status as StartedGame["status"],
  activeRound: game.activeRound!,
  activeRolePosition: game.activeRolePosition!,
});

export class GameService extends Context.Service<GameService>()("GameService", {
  make: Effect.gen(function* () {
    const repository = yield* GameRepository;

    const create = Effect.fn("GameService.create")(function* () {
      return yield* repository.insert();
    });

    const get = Effect.fn("GameService.get")(function* () {
      const game = yield* repository.findFirst();
      if (game === undefined) return yield* new GameNotFoundError();
      return game;
    });

    const getStarted = Effect.fn("GameService.getStarted")(function* () {
      const game = yield* repository.findFirst();
      if (game === undefined) return yield* new GameNotFoundError();
      if (game.status === "waiting") return yield* new GameNotStartedError();
      return toStartedGame(game);
    });

    const updateStatus = Effect.fn("GameService.updateStatus")(function* (status: GameStatus) {
      return yield* repository.updateStatus(status);
    });

    const updateActiveRound = Effect.fn("GameService.updateActiveRound")(function* (
      update: ActiveRoundUpdate,
    ) {
      return toStartedGame(yield* repository.updateActiveRound(update));
    });

    const updateActiveRolePosition = Effect.fn("GameService.updateActiveRolePosition")(function* (
      position: number,
    ) {
      return toStartedGame(yield* repository.updateActiveRolePosition(position));
    });

    return { create, get, getStarted, updateStatus, updateActiveRound, updateActiveRolePosition };
  }),
}) {
  static readonly layer = Layer.effect(GameService, GameService.make);
}
