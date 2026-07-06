import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { PlayerService, PlayerServiceLive } from "./player-service";
import { PlayerRepository } from "./player-repository";
import { UserNameLookup } from "../user/user-service";
import { DatabaseError } from "../../core";

const makePlayerRepoLayer = (initialRows: any[] = []) => {
  const rows = [...initialRows];
  return Layer.sync(PlayerRepository, () => ({
    insert: (args: any) => {
      rows.push(args);
      return Effect.succeed(args);
    },
    findAll: () => Effect.succeed([...rows]),
    findByUserId: (userId: string) => Effect.succeed(rows.find((r) => r.userId === userId)),
    updateStatus: (userId: string, status: string) => {
      const idx = rows.findIndex((r) => r.userId === userId);
      if (idx >= 0) rows[idx] = { ...rows[idx], status };
      return Effect.succeed(rows[idx]);
    },
    remove: () => Effect.succeed(undefined as void),
  }));
};

const makeNameLookupLayer = (names: Record<string, string> = {}) =>
  Layer.succeed(UserNameLookup, {
    getName: (userId: string) => Effect.succeed(names[userId] ?? userId),
    getNames: (userIds: ReadonlyArray<string>) =>
      Effect.succeed(
        new Map(userIds.map((id) => [id, names[id] ?? id] as const)) as ReadonlyMap<string, string>,
      ),
  });

const makeFailingNameLookupLayer = () =>
  Layer.succeed(UserNameLookup, {
    getName: () => Effect.fail(new DatabaseError({ message: "lookup failed" })),
    getNames: () => Effect.fail(new DatabaseError({ message: "lookup failed" })),
  });

describe("PlayerService", () => {
  it("create returns a new player", () =>
    Effect.gen(function* () {
      const playerService = yield* PlayerService;
      const result = yield* playerService.create({ userId: "user-1", isAdmin: true });
      expect(result.userId).toBe("user-1");
      expect(result.isAdmin).toBe(true);
      expect(result.status).toBe("not-ready");
      expect(result.displayName).toBe("user-1");
    }).pipe(
      Effect.provide(
        PlayerServiceLive.pipe(
          Layer.provide(Layer.mergeAll(makePlayerRepoLayer(), makeNameLookupLayer())),
        ),
      ),
      Effect.runPromise,
    ));

  it("getAll returns all players", () =>
    Effect.gen(function* () {
      const playerService = yield* PlayerService;
      const result = yield* playerService.getAll();
      expect(result).toHaveLength(2);
      expect(result[0].userId).toBe("u1");
      expect(result[1].status).toBe("not-ready");
    }).pipe(
      Effect.provide(
        PlayerServiceLive.pipe(
          Layer.provide(
            Layer.mergeAll(
              makePlayerRepoLayer([
                { userId: "u1", isAdmin: true, status: "ready" },
                { userId: "u2", isAdmin: false, status: "not-ready" },
              ]),
              makeNameLookupLayer(),
            ),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("updateStatus changes player status", () =>
    Effect.gen(function* () {
      const playerService = yield* PlayerService;
      const result = yield* playerService.updateStatus({ userId: "u1", status: "ready" });
      expect(result.status).toBe("ready");
    }).pipe(
      Effect.provide(
        PlayerServiceLive.pipe(
          Layer.provide(
            Layer.mergeAll(
              makePlayerRepoLayer([{ userId: "u1", isAdmin: true, status: "not-ready" }]),
              makeNameLookupLayer(),
            ),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("enriches players with displayName from UserNameLookup", () =>
    Effect.gen(function* () {
      const playerService = yield* PlayerService;
      const result = yield* playerService.getAll();
      expect(result).toEqual([
        { userId: "host-id", isAdmin: true, status: "ready", displayName: "Quiz Host" },
        { userId: "alice-id", isAdmin: false, status: "ready", displayName: "Alice" },
        { userId: "bob-id", isAdmin: false, status: "not-ready", displayName: "Bob" },
      ]);
    }).pipe(
      Effect.provide(
        PlayerServiceLive.pipe(
          Layer.provide(
            Layer.mergeAll(
              makePlayerRepoLayer([
                { userId: "host-id", isAdmin: true, status: "ready" },
                { userId: "alice-id", isAdmin: false, status: "ready" },
                { userId: "bob-id", isAdmin: false, status: "not-ready" },
              ]),
              makeNameLookupLayer({
                "host-id": "Quiz Host",
                "alice-id": "Alice",
                "bob-id": "Bob",
              }),
            ),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("includes displayName on newly-created guest player", () =>
    Effect.gen(function* () {
      const playerService = yield* PlayerService;
      const result = yield* playerService.create({ userId: "guest-charlie", isAdmin: false });
      expect(result.displayName).toBe("Charlie");
    }).pipe(
      Effect.provide(
        PlayerServiceLive.pipe(
          Layer.provide(
            Layer.mergeAll(
              makePlayerRepoLayer(),
              makeNameLookupLayer({ "guest-charlie": "Charlie" }),
            ),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("falls back to userId when display name lookup fails", () =>
    Effect.gen(function* () {
      const playerService = yield* PlayerService;
      const result = yield* playerService.create({ userId: "user-without-name", isAdmin: false });
      expect(result.displayName).toBe("user-without-name");
    }).pipe(
      Effect.provide(
        PlayerServiceLive.pipe(
          Layer.provide(Layer.mergeAll(makePlayerRepoLayer(), makeFailingNameLookupLayer())),
        ),
      ),
      Effect.runPromise,
    ));
});
