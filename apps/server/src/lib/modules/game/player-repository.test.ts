import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { PlayerRepository, PlayerRepositoryLive } from "./player-repository";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";

const players: any[] = [];

const MockDrizzle = Layer.succeed(SqliteDrizzle, {
  insert: () => ({
    values: (row: any) => ({
      returning: () => {
        const p = { ...row };
        players.push(p);
        return Promise.resolve([p]);
      },
    }),
  }),
  select: () => ({
    from: () => {
      const result = Promise.resolve([...players]);
      // Drizzle queries are thenable AND have .where()
      (result as any).where = () => Promise.resolve([...players]);
      return result;
    },
  }),
  update: () => ({
    set: (values: any) => ({
      where: () => ({
        returning: () => {
          if (players.length > 0) Object.assign(players[0], values);
          return Promise.resolve([players[0]]);
        },
      }),
    }),
  }),
  delete: () => ({
    where: () => Promise.resolve(),
  }),
} as any);

const TestLayer = PlayerRepositoryLive.pipe(Layer.provide(MockDrizzle));

describe("PlayerRepository", () => {
  test("insert returns a player", async () => {
    players.length = 0;

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* PlayerRepository;
        return yield* repo.insert({
          userId: "u1",
          isAdmin: true,
          status: "connected",
        });
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result.userId).toBe("u1");
    expect(result.isAdmin).toBe(true);
    expect(result.status).toBe("connected");
  });

  test("findAll returns all players", async () => {
    players.length = 0;
    players.push(
      { userId: "u1", isAdmin: true, status: "connected" },
      { userId: "u2", isAdmin: false, status: "connected" },
    );

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* PlayerRepository;
        return yield* repo.findAll();
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result).toHaveLength(2);
  });

  test("updateStatus updates the player status", async () => {
    players.length = 0;
    players.push({ userId: "u1", isAdmin: true, status: "connected" });

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* PlayerRepository;
        return yield* repo.updateStatus("u1", "disconnected");
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result.status).toBe("disconnected");
  });

  test("remove does not throw", async () => {
    players.length = 0;

    await expect(
      Effect.runPromise(
        Effect.gen(function* () {
          const repo = yield* PlayerRepository;
          return yield* repo.remove("u1");
        }).pipe(Effect.provide(TestLayer)),
      ),
    ).resolves.toBeUndefined();
  });
});
