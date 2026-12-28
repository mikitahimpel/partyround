import { Context, Effect, Layer } from "effect";
import { Database } from "@partyround/server-db";
import { inArray } from "drizzle-orm";
import { user } from "@partyround/server-db/schema/user";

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

const NO_USERS: ReadonlyArray<UserRow> = [];
const NO_NAMES: ReadonlyArray<UserNameRow> = [];

export class UserRepository extends Context.Service<UserRepository>()("UserRepository", {
  make: Effect.gen(function* () {
    const database = yield* Database;

    const findByIds = Effect.fn("UserRepository.findByIds")(function* (ids: ReadonlyArray<string>) {
      if (ids.length === 0) return NO_USERS;
      const rows: ReadonlyArray<UserRow> = yield* database.use((db) =>
        db
          .select({ id: user.id, name: user.name, email: user.email, isGuest: user.isGuest })
          .from(user)
          .where(inArray(user.id, [...ids])),
      );
      return rows;
    });

    const findNamesByIds = Effect.fn("UserRepository.findNamesByIds")(function* (
      ids: ReadonlyArray<string>,
    ) {
      if (ids.length === 0) return NO_NAMES;
      const rows: ReadonlyArray<UserNameRow> = yield* database.use((db) =>
        db
          .select({ id: user.id, name: user.name })
          .from(user)
          .where(inArray(user.id, [...ids])),
      );
      return rows;
    });

    return { findByIds, findNamesByIds };
  }),
}) {
  static readonly layer = Layer.effect(UserRepository, UserRepository.make);
}
