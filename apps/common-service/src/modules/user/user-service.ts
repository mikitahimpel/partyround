import { inArray } from "drizzle-orm";
import { type Database, schema } from "../../infra/db";

export const buildGetUsersByIds =
  ({ db }: { db: Database }) =>
  async (ids: string[]) => {
    const users = await db.query.user.findMany({
      where: inArray(schema.user.id, ids),
    });

    return users;
  };
