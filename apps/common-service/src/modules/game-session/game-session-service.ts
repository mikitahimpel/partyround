import { eq } from "drizzle-orm";
import { Logger } from "../../infra/logger";
import { Database, schema } from "../../infra/db";
import { generateConnectionString } from "./connection-string-generator";

export const buildCreateGameSession =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  async ({ userId, name }: { userId: string; name: string }) => {
    logger.info("Creating game session", { createdBy: userId });
    const gameSession = (
      await db
        .insert(schema.gameSession)
        .values({
          createdBy: userId,
          connectionString: generateConnectionString(),
          name,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning()
    )[0];
    logger.info("Game session created", { gameSession });

    return gameSession;
  };

export const buildGetGameSessionByConnectionString =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  async (connectionString: string) => {
    const gameSession = await db.query.gameSession.findFirst({
      where: eq(schema.gameSession.connectionString, connectionString),
    });
    if (!gameSession) {
      logger.error("Game session not found", { connectionString });

      throw new Error("Game session not found");
    }

    return gameSession;
  };
