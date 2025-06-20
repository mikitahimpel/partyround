import type { Logger } from "../../infra/logger";
import { type Database, schema } from "../../infra/db";
import { eq } from "drizzle-orm";

export const buildCreateGame =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  async () => {
    logger.info("Start to create game");
    await db.insert(schema.game).values({});
    logger.info("Game created");
  };

export const buildStartGame =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  async ({ userId }: { userId: string }) => {
    logger.info("Start to start game");
    const player = (
      await db
        .select()
        .from(schema.player)
        .where(eq(schema.player.userId, userId))
    )[0];
    if (!player.isAdmin) {
      logger.warn("Can not start game");
      return;
    }
    const game = (
      await db
        .update(schema.game)
        .set({
          status: "playing",
        })
        .returning()
    )[0];
    logger.info("Game started");
    return game;
  };

export const buildGetGame =
  ({ db }: { db: Database }) =>
  async () => {
    const game = await db.query.game.findFirst();
    console.log("game", game);
    if (!game) {
      return null;
    }
    return game;
  };
