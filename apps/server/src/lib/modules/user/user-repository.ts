import { Context, Effect, Layer } from "effect";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";
import { inArray } from "drizzle-orm";
import { user } from "@partyround/db/schema/user";
import { DatabaseError } from "../../core";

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

export class UserRepository extends Context.Tag("UserRepository")<
  UserRepository,
  {
    readonly findByIds: (
      ids: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<UserRow>, DatabaseError>;
    readonly findNamesByIds: (
      ids: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<UserNameRow>, DatabaseError>;
  }
>() {}

export const UserRepositoryLive = Layer.effect(
  UserRepository,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle;

    return {
      findByIds: (ids) =>
        Effect.tryPromise({
          try: async () => {
            if (ids.length === 0) return [];
            return db
              .select({ id: user.id, name: user.name, email: user.email, isGuest: user.isGuest })
              .from(user)
              .where(inArray(user.id, [...ids]));
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      findNamesByIds: (ids) =>
        Effect.tryPromise({
          try: async () => {
            if (ids.length === 0) return [];
            return db
              .select({ id: user.id, name: user.name })
              .from(user)
              .where(inArray(user.id, [...ids]));
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),
    };
  }),
);
