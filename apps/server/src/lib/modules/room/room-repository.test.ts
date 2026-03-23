import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { RoomRepository, RoomRepositoryLive } from "./room-repository";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";

const rooms: any[] = [];

const MockDrizzle = Layer.succeed(SqliteDrizzle, {
  insert: () => ({
    values: (row: any) => ({
      returning: () => {
        rooms.push(row);
        return Promise.resolve([row]);
      },
    }),
  }),
  select: () => ({
    from: () => ({
      where: () => Promise.resolve([...rooms]),
    }),
  }),
  update: () => ({
    set: () => ({
      where: () => ({
        returning: () => {
          const updated = rooms[0] ? { ...rooms[0] } : undefined;
          return Promise.resolve(updated ? [updated] : []);
        },
      }),
    }),
  }),
} as any);

const TestLayer = RoomRepositoryLive.pipe(Layer.provide(MockDrizzle));

describe("RoomRepository", () => {
  test("insert stores and returns a room", async () => {
    rooms.length = 0;

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* RoomRepository;
        return yield* repo.insert({
          id: "r1",
          code: "ABC123",
          name: "Test Room",
          mode: "quiz",
          status: "created",
          maxPlayers: 8,
          createdBy: "user-1",
          coverImageUrl: null,
          settings: { maxPlayers: 8 } as any,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result.id).toBe("r1");
    expect(result.code).toBe("ABC123");
    expect(result.name).toBe("Test Room");
  });

  test("findByCode returns room from store", async () => {
    rooms.length = 0;
    rooms.push({
      id: "r1",
      code: "XYZ789",
      name: "Found Room",
      mode: "who-am-i",
      status: "open",
      maxPlayers: 6,
      createdBy: "user-1",
    });

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* RoomRepository;
        return yield* repo.findByCode("XYZ789");
      }).pipe(Effect.provide(TestLayer)),
    );

    // Mock returns all rooms; in real DB it would filter
    expect(result).toBeDefined();
    expect(result!.name).toBe("Found Room");
  });

  test("findByCreatedBy returns rooms", async () => {
    rooms.length = 0;
    rooms.push(
      { id: "r1", code: "A", name: "Room A", createdBy: "user-1" },
      { id: "r2", code: "B", name: "Room B", createdBy: "user-1" },
    );

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* RoomRepository;
        return yield* repo.findByCreatedBy("user-1");
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result).toHaveLength(2);
  });
});
