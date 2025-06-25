import { ResultAsync } from "neverthrow";
import { Database, schema } from "../../infra/db";
import { UnknownError } from "../../common/errors";

export const buildCreateRole =
  ({ db }: { db: Database }) =>
  ({
    round,
    createdBy,
    createdTo,
  }: {
    round: number;
    createdBy: string;
    createdTo: string;
  }) =>
    ResultAsync.fromPromise(
      db
        .insert(schema.role)
        .values({
          createdBy,
          createdTo,
          round,
        })
        .returning(),
      (error) => (error instanceof Error ? error : new UnknownError()),
    ).map(([role]) => role);
