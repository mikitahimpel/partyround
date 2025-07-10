import { ResultAsync } from "neverthrow";
import { GameStatus, StartedGame } from "@who-am-i/core";
import { schema, type Database } from "../../infra/db";
import { createDatabaseError } from "../../common/errors";

export const buildUpdateActiveRoundAndStatusRepo =
  ({ db }: { db: Database }) =>
  ({ activeRound, status }: { activeRound: number; status: GameStatus }) =>
    ResultAsync.fromPromise(
      db
        .update(schema.game)
        .set({ activeRound, status, activeRolePosition: 0 })
        .returning()
        .then(([game]) => game as StartedGame),
      createDatabaseError,
    );
