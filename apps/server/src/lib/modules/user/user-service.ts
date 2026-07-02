import { Context, Effect, Layer } from "effect";
import { DatabaseError } from "../../core";
import { UserRepository } from "./user-repository";

export type UserInfo = {
  readonly id: string;
  readonly name: string;
  readonly email: string | null;
  readonly isGuest: boolean;
};

export class UserService extends Context.Tag("UserService")<
  UserService,
  {
    readonly getByIds: (
      ids: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<UserInfo>, DatabaseError>;
  }
>() {}

export class UserNameLookup extends Context.Tag("UserNameLookup")<
  UserNameLookup,
  {
    readonly getName: (userId: string) => Effect.Effect<string, DatabaseError>;
    readonly getNames: (
      userIds: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyMap<string, string>, DatabaseError>;
  }
>() {}

export const UserServiceLive = Layer.effect(
  UserService,
  Effect.gen(function* () {
    const repository = yield* UserRepository;

    return {
      getByIds: (ids) =>
        Effect.map(repository.findByIds(ids), (rows) =>
          rows.map((r) => ({
            id: r.id,
            name: r.name,
            email: r.email ?? null,
            isGuest: Boolean(r.isGuest),
          })),
        ),
    };
  }),
);

export const UserNameLookupLive = Layer.effect(
  UserNameLookup,
  Effect.gen(function* () {
    const repository = yield* UserRepository;

    const getNames = (userIds: ReadonlyArray<string>) =>
      Effect.map(repository.findNamesByIds(userIds), (rows) => {
        const map = new Map<string, string>();
        for (const row of rows) {
          map.set(row.id, row.name);
        }
        return map as ReadonlyMap<string, string>;
      });

    return {
      getName: (userId) => Effect.map(getNames([userId]), (map) => map.get(userId) ?? userId),
      getNames,
    };
  }),
);
