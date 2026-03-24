import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { PlayerRepository, PlayerRepositoryLive } from "./player-repository";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";

const makeMockDrizzle = (initialPlayers: any[] = []) => {
  const players = [...initialPlayers];
  return Layer.sync(
    SqliteDrizzle,
    () =>
      ({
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
      }) as any,
  );
};

describe("PlayerRepository", () => {
  it("insert returns a player", () =>
    Effect.gen(function* () {
      const repo = yield* PlayerRepository;
      const result = yield* repo.insert({ userId: "u1", isAdmin: true, status: "ready" });
      expect(result.userId).toBe("u1");
      expect(result.isAdmin).toBe(true);
      expect(result.status).toBe("ready");
    }).pipe(
      Effect.provide(PlayerRepositoryLive.pipe(Layer.provide(makeMockDrizzle()))),
      Effect.runPromise,
    ));

  it("findAll returns all players", () =>
    Effect.gen(function* () {
      const repo = yield* PlayerRepository;
      const result = yield* repo.findAll();
      expect(result).toHaveLength(2);
    }).pipe(
      Effect.provide(
        PlayerRepositoryLive.pipe(
          Layer.provide(
            makeMockDrizzle([
              { userId: "u1", isAdmin: true, status: "ready" },
              { userId: "u2", isAdmin: false, status: "ready" },
            ]),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("updateStatus updates the player status", () =>
    Effect.gen(function* () {
      const repo = yield* PlayerRepository;
      const result = yield* repo.updateStatus("u1", "disconnected");
      expect(result.status).toBe("disconnected");
    }).pipe(
      Effect.provide(
        PlayerRepositoryLive.pipe(
          Layer.provide(makeMockDrizzle([{ userId: "u1", isAdmin: true, status: "ready" }])),
        ),
      ),
      Effect.runPromise,
    ));

  it("remove does not throw", () =>
    Effect.gen(function* () {
      const repo = yield* PlayerRepository;
      const result = yield* repo.remove("u1");
      expect(result).toBeUndefined();
    }).pipe(
      Effect.provide(PlayerRepositoryLive.pipe(Layer.provide(makeMockDrizzle()))),
      Effect.runPromise,
    ));
});
