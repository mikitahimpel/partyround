import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { RoleRepository, RoleRepositoryLive } from "./role-repository";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";

const makeMockDrizzle = (initialRoles: any[] = []) => {
  const roles = [...initialRoles];
  return Layer.sync(
    SqliteDrizzle,
    () =>
      ({
        insert: () => ({
          values: (row: any) => ({
            returning: () => {
              const r = { ...row, name: null, isGuessed: false };
              roles.push(r);
              return Promise.resolve([r]);
            },
          }),
        }),
        select: () => ({
          from: () => ({
            where: () => Promise.resolve([...roles]),
          }),
        }),
        update: () => ({
          set: (values: any) => ({
            where: () => ({
              returning: () => {
                if (roles.length > 0) Object.assign(roles[0], values);
                return Promise.resolve([roles[0]]);
              },
            }),
          }),
        }),
      }) as any,
  );
};

describe("RoleRepository", () => {
  it("create returns a role", () =>
    Effect.gen(function* () {
      const repo = yield* RoleRepository;
      const result = yield* repo.create({
        createdBy: "u1",
        createdTo: "u2",
        round: 1,
        position: 0,
      });
      expect(result.createdBy).toBe("u1");
      expect(result.createdTo).toBe("u2");
      expect(result.round).toBe(1);
      expect(result.name).toBe(null);
      expect(result.isGuessed).toBe(false);
    }).pipe(
      Effect.provide(RoleRepositoryLive.pipe(Layer.provide(makeMockDrizzle()))),
      Effect.runPromise,
    ));

  it("getAllByRound returns roles for the round", () =>
    Effect.gen(function* () {
      const repo = yield* RoleRepository;
      const result = yield* repo.getAllByRound(1);
      expect(result).toHaveLength(2);
    }).pipe(
      Effect.provide(
        RoleRepositoryLive.pipe(
          Layer.provide(
            makeMockDrizzle([
              {
                createdBy: "u1",
                createdTo: "u2",
                round: 1,
                position: 0,
                name: "Einstein",
                isGuessed: false,
              },
              {
                createdBy: "u2",
                createdTo: "u1",
                round: 1,
                position: 1,
                name: "Mozart",
                isGuessed: false,
              },
            ]),
          ),
        ),
      ),
      Effect.runPromise,
    ));
});
