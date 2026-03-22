import { Context, Effect, Layer } from "effect";
import { DatabaseError } from "../../core";
import { UserRepository } from "./user-repository";

export interface UserInfo {
  readonly id: string;
  readonly name: string;
  readonly email: string | null;
  readonly isGuest: boolean;
}

export class UserService extends Context.Tag("UserService")<
  UserService,
  {
    readonly getByIds: (
      ids: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<UserInfo>, DatabaseError>;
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
