import { Logger } from "../../infra/logger";
import { Database, schema } from "../../infra/db";
import { generateConnectionString } from "./connection-string-generator";

export const buildCreateGameSession =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  async ({ userId, name }: { userId: string; name: string }) => {
    logger.info("Creating game session", { createdBy: userId });
    const gameSession = (await db.insert(schema.gameSession).values({
      createdBy: userId,
      connectionString: generateConnectionString(),
      name,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning())[0];
    logger.info("Game session created", { gameSession });
    return gameSession;
  };
