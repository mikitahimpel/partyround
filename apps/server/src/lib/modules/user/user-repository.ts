import { Context, Effect, Layer } from "effect";
import { Database } from "@partyround/db";
import { inArray } from "drizzle-orm";
import { user } from "@partyround/db/schema/user";
import type { DatabaseError } from "../../core";

export type UserRow = {
  readonly id: string;
  readonly name: string;
  readonly email: string | null;
  readonly isGuest: boolean | null;
};

export type UserNameRow = {
  readonly id: string;
  readonly name: string;
};

export class UserRepository extends Context.Service<
  UserRepository,
  {
    readonly findByIds: (
      ids: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<UserRow>, DatabaseError>;
    readonly findNamesByIds: (
      ids: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<UserNameRow>, DatabaseError>;
  }
>()("UserRepository") {}

export const UserRepositoryLive = Layer.effect(
  UserRepository,
  Effect.gen(function* () {
    const database = yield* Database;

    return {
      findByIds: (ids) =>
        database.use(async (db) => {
          if (ids.length === 0) return [];
          return db
            .select({ id: user.id, name: user.name, email: user.email, isGuest: user.isGuest })
            .from(user)
            .where(inArray(user.id, [...ids]));
        }),

      findNamesByIds: (ids) =>
        database.use(async (db) => {
          if (ids.length === 0) return [];
          return db
            .select({ id: user.id, name: user.name })
            .from(user)
            .where(inArray(user.id, [...ids]));
        }),
    };
  }),
);
