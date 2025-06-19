import type { Player, PlayerStatus } from "@who-am-i/core";
import type { Logger } from "../../infra/logger";
import { type Database, schema } from "../../infra/db";
import { eq } from "drizzle-orm";

export const buildCreatePlayer =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  async ({ userId, isAdmin }: { userId: string; isAdmin: boolean }) => {
    logger.info("Start to create player");
    const player = {
      userId,
      isAdmin,
      status: "connected",
    } satisfies Player;
    await db.insert(schema.player).values(player);
    logger.info("Player created");
    return player;
  };

export const buildDeletePlayer =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  async (userId: string) => {
    logger.info("Start to delete player");
    db.delete(schema.player).where(eq(schema.player.userId, userId));
    logger.info("Player deleted");
  };

export const buildUpdatePlayerStatus =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  async ({ userId, status }: { userId: string; status: PlayerStatus }) => {
    logger.info("Start to update player status");
    const player = (
      await db
        .update(schema.player)
        .set({ status })
        .where(eq(schema.player.userId, userId))
        .returning()
    )[0];
    logger.info("Player status updated");
    return player;
  };

export const buildGetAllPlayers =
  ({ db }: { db: Database }) =>
  () =>
    db.query.player.findMany().catch((e) => {
      console.error(e);
      return [];
    });
