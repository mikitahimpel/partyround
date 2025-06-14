import { Game, Player } from "../../core/domain";
import { Storage, Logger, CoreStorage } from "../../core/infra";

export const createCreateGame =
  ({ storage, logger }: { storage: Storage; logger: Logger }) =>
  async () => {
    logger.info("Start to create game");
    const game = {
      id: "1",
      status: "waiting",
      connectionString: "hello",
      players: [],
      rounds: [],
    } satisfies Game;
    await storage.put(`game`, game);
    logger.info("Game created");
  };

export const createStartGame =
  ({ storage, logger }: { storage: CoreStorage; logger: Logger }) =>
  async ({ playerId }: { playerId: number }) => {
    logger.info("Start to start game");
    const player = (await storage.get(`player:${playerId}`)) as Player;
    if (!player.isAdmin) {
      logger.warn("Can not start game");
      return;
    }
    const game = await storage.transaction(async (tx) => {
      const game = (await tx.get("game")) as Game;
      game.status = "playing";
      await tx.put(game);
      return game;
    });
    logger.info("Game started");
    return game;
  };

export const createGetGame =
  ({ storage }: { storage: Storage }) =>
  async () =>
    (await storage.get("game")) as Game;
