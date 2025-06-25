import type { PlayerStatus } from "@who-am-i/core";
import type { Logger } from "../../infra/logger";
import { type Database, schema } from "../../infra/db";
import { eq } from "drizzle-orm";
import { ResultAsync } from "neverthrow";
import { UnknownError } from "../../common/errors";

export const buildCreatePlayer =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  ({ userId, isAdmin }: { userId: string; isAdmin: boolean }) => {
    logger.info("Start to create player");
    return ResultAsync.fromPromise(
      db
        .insert(schema.player)
        .values({
          userId,
          isAdmin,
          status: "not ready",
        })
        .returning()
        .then(([player]) => player),
      (error) => (error instanceof Error ? error : new UnknownError()),
    )
      .andTee(() => logger.info("Player created"))
      .orTee((error) =>
        logger.error("Failed to create player", { error: error.message }),
      );
  };

export const buildDeletePlayer =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  (userId: string) => {
    logger.info("Start to delete player");
    return ResultAsync.fromPromise(
      db.delete(schema.player).where(eq(schema.player.userId, userId)),
      (error) => (error instanceof Error ? error : new UnknownError()),
    ).andTee(() => logger.info("Player deleted"));
  };

export const buildUpdatePlayerStatus =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  ({ userId, status }: { userId: string; status: PlayerStatus }) => {
    logger.info("Start to update player status", { userId, status });
    return ResultAsync.fromPromise(
      db
        .update(schema.player)
        .set({ status })
        .where(eq(schema.player.userId, userId))
        .returning()
        .then((player) => player[0]),
      (error) => (error instanceof Error ? error : new UnknownError()),
    ).andTee(() => logger.info("Player status updated"));
  };

export const buildGetAllPlayers =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  () =>
    ResultAsync.fromPromise(db.query.player.findMany(), (error) =>
      error instanceof Error ? error : new UnknownError(),
    ).orTee((error) =>
      logger.error("Failed to get all players", { error: error.message }),
    );
