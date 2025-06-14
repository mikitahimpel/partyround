import { Player, PlayerStatus } from "../../core/domain";
import { Logger, Storage, CoreStorage } from "../../core/infra";

export const createCreatePlayer =
  ({ storage, logger }: { storage: Storage; logger: Logger }) =>
  async ({ userId, isAdmin }: { userId: string; isAdmin: boolean }) => {
    logger.info("Start to create player");
    const player = {
      userId,
      isAdmin,
      name: `Player ${userId}`,
      status: "connected",
    } satisfies Player;
    await storage.put(`player:${userId}`, player);
    logger.info("Player created");

    return player;
  };

export const createDeletePlayer =
  ({ storage, logger }: { storage: Storage; logger: Logger }) =>
  async (userId: string) => {
    logger.info("Start to delete player");
    await storage.delete(`player:${userId}`);
    logger.info("Player deleted");
  };

export const createUpdatePlayerStatus =
  ({ storage, logger }: { storage: CoreStorage; logger: Logger }) =>
  async ({ userId, status }: { userId: string; status: PlayerStatus }) => {
    logger.info("Start to update player status");
    const player = await storage.transaction(async (tx) => {
      const player = (await tx.get(`player:${userId}`)) as Player;
      player.status = status;
      await tx.put(`player:${userId}`, player);
      return player;
    });
    logger.info("Player status updated");
    return player;
  };

export const createGetAllPlayers =
  ({ storage }: { storage: Storage }) =>
  () =>
    storage
      .list({ prefix: "player:" })
      .then((result) => Array.from(result.values()) as Player[]);
