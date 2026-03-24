import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { RoomRepository, RoomRepositoryLive } from "./room-repository";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";

const makeMockDrizzle = (initialRooms: any[] = []) => {
  const rooms = [...initialRooms];
  return Layer.sync(
    SqliteDrizzle,
    () =>
      ({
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
      }) as any,
  );
};

describe("RoomRepository", () => {
  it("insert stores and returns a room", () =>
    Effect.gen(function* () {
      const repo = yield* RoomRepository;
      const result = yield* repo.insert({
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
      expect(result.id).toBe("r1");
      expect(result.code).toBe("ABC123");
      expect(result.name).toBe("Test Room");
    }).pipe(
      Effect.provide(RoomRepositoryLive.pipe(Layer.provide(makeMockDrizzle()))),
      Effect.runPromise,
    ));

  it("findByCode returns room from store", () =>
    Effect.gen(function* () {
      const repo = yield* RoomRepository;
      const result = yield* repo.findByCode("XYZ789");
      expect(result).toBeDefined();
      expect(result!.name).toBe("Found Room");
    }).pipe(
      Effect.provide(
        RoomRepositoryLive.pipe(
          Layer.provide(
            makeMockDrizzle([
              {
                id: "r1",
                code: "XYZ789",
                name: "Found Room",
                mode: "who-am-i",
                status: "open",
                maxPlayers: 6,
                createdBy: "user-1",
              },
            ]),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("findByCreatedBy returns rooms", () =>
    Effect.gen(function* () {
      const repo = yield* RoomRepository;
      const result = yield* repo.findByCreatedBy("user-1");
      expect(result).toHaveLength(2);
    }).pipe(
      Effect.provide(
        RoomRepositoryLive.pipe(
          Layer.provide(
            makeMockDrizzle([
              { id: "r1", code: "A", name: "Room A", createdBy: "user-1" },
              { id: "r2", code: "B", name: "Room B", createdBy: "user-1" },
            ]),
          ),
        ),
      ),
      Effect.runPromise,
    ));
});
