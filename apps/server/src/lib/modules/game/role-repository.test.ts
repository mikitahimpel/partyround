import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { RoleRepository, RoleRepositoryLive } from "./role-repository";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";

const roles: any[] = [];

const MockDrizzle = Layer.succeed(SqliteDrizzle, {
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
} as any);

const TestLayer = RoleRepositoryLive.pipe(Layer.provide(MockDrizzle));

describe("RoleRepository", () => {
  test("create returns a role", async () => {
    roles.length = 0;

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* RoleRepository;
        return yield* repo.create({
          createdBy: "u1",
          createdTo: "u2",
          round: 1,
          position: 0,
        });
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result.createdBy).toBe("u1");
    expect(result.createdTo).toBe("u2");
    expect(result.round).toBe(1);
    expect(result.name).toBe(null);
    expect(result.isGuessed).toBe(false);
  });

  test("getAllByRound returns roles for the round", async () => {
    roles.length = 0;
    roles.push(
      {
        createdBy: "u1",
        createdTo: "u2",
        round: 1,
        position: 0,
        name: "Einstein",
        isGuessed: false,
      },
      { createdBy: "u2", createdTo: "u1", round: 1, position: 1, name: "Mozart", isGuessed: false },
    );

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* RoleRepository;
        return yield* repo.getAllByRound(1);
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result).toHaveLength(2);
  });
});
