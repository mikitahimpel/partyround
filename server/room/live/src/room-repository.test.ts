import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { RoomRepository } from "./room-repository";
import { Database } from "@partyround/server-db";

const makeMockDrizzle = (initialRooms: any[] = []) => {
  const rooms = [...initialRooms];
  return Database.fromClient({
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
};

// Every stored room has one; the repository hands it on as the room's updatedAt.
const updatedAt = new Date("2027-01-01T12:00:00Z");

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
      Effect.provide(RoomRepository.layer.pipe(Layer.provide(makeMockDrizzle()))),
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
        RoomRepository.layer.pipe(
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
                updatedAt: new Date("2027-01-01T12:00:00Z"),
              },
            ]),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("findByCode reads a room of a retired game as missing", () =>
    Effect.gen(function* () {
      const repo = yield* RoomRepository;
      expect(yield* repo.findByCode("OLD111")).toBeUndefined();
    }).pipe(
      Effect.provide(
        RoomRepository.layer.pipe(
          Layer.provide(
            makeMockDrizzle([
              {
                id: "r1",
                code: "OLD111",
                name: "Old room",
                mode: "signal",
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
      expect(result.map((room) => room.code)).toEqual(["A", "B"]);
    }).pipe(
      Effect.provide(
        RoomRepository.layer.pipe(
          Layer.provide(
            makeMockDrizzle([
              { id: "r1", code: "A", name: "Room A", mode: "quiz", createdBy: "user-1", updatedAt },
              {
                id: "r2",
                code: "B",
                name: "Room B",
                mode: "board",
                createdBy: "user-1",
                updatedAt,
              },
              // A game the app no longer offers: the row stays, the list leaves it out.
              {
                id: "r3",
                code: "C",
                name: "Room C",
                mode: "signal",
                createdBy: "user-1",
                updatedAt,
              },
            ]),
          ),
        ),
      ),
      Effect.runPromise,
    ));
});
