import { Context, Effect, Layer } from "effect";
import { UserRepository, type UserNameRow, type UserRow } from "./user-repository";

export type UserInfo = {
  readonly id: string;
  readonly name: string;
  readonly email: string | null;
  readonly isGuest: boolean;
};

const toUserInfo = (row: UserRow): UserInfo => ({
  id: row.id,
  name: row.name,
  email: row.email ?? null,
  isGuest: Boolean(row.isGuest),
});

const toNameMap = (rows: ReadonlyArray<UserNameRow>): ReadonlyMap<string, string> =>
  new Map(rows.map((row) => [row.id, row.name]));

export class UserService extends Context.Service<UserService>()("UserService", {
  make: Effect.gen(function* () {
    const repository = yield* UserRepository;

    const getByIds = Effect.fn("UserService.getByIds")(function* (ids: ReadonlyArray<string>) {
      const rows = yield* repository.findByIds(ids);
      return rows.map(toUserInfo);
    });

    return { getByIds };
  }),
}) {
  static readonly layer = Layer.effect(UserService, UserService.make);
}

export class UserNameLookup extends Context.Service<UserNameLookup>()("UserNameLookup", {
  make: Effect.gen(function* () {
    const repository = yield* UserRepository;

    const getNames = Effect.fn("UserNameLookup.getNames")(function* (
      userIds: ReadonlyArray<string>,
    ) {
      return toNameMap(yield* repository.findNamesByIds(userIds));
    });

    const getName = Effect.fn("UserNameLookup.getName")(function* (userId: string) {
      const names = yield* getNames([userId]);
      return names.get(userId) ?? userId;
    });

    return { getName, getNames };
  }),
}) {
  static readonly layer = Layer.effect(UserNameLookup, UserNameLookup.make);
}
