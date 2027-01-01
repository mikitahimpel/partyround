import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { RoomService } from "@partyround/server-room-contract";
import { fakeSessionService } from "@partyround/server-room-contract/testing";
import { RoomServiceLive } from "./room-service";
import { RoomRepository } from "./room-repository";

// The room repository over these rooms, with the room's sessions kept in memory.
const makeRoomRepoLayer = (initialRooms: any[] = []) => {
  const rooms = [...initialRooms];
  const repository = Layer.sync(RoomRepository, () => ({
    insert: (values: any) => {
      rooms.push(values);
      return Effect.succeed(values as any);
    },
    findByCode: (code: string) => Effect.succeed(rooms.find((r) => r.code === code)),
    findByCreatedBy: (userId: string) =>
      Effect.succeed(rooms.filter((r) => r.createdBy === userId)),
    update: (code: string, values: any) => {
      const idx = rooms.findIndex((r) => r.code === code);
      if (idx === -1) return Effect.succeed(undefined);
      rooms[idx] = { ...rooms[idx], ...values };
      return Effect.succeed(rooms[idx] as any);
    },
  }));
  return Layer.mergeAll(repository, fakeSessionService());
};

describe("RoomService", () => {
  it("create returns a room with generated code", () =>
    Effect.gen(function* () {
      const roomService = yield* RoomService;
      const result = yield* roomService.create({
        name: "Test Room",
        mode: "quiz",
        settings: { maxPlayers: 8 },
        createdBy: "user-1",
      });
      expect(result.name).toBe("Test Room");
      expect(result.mode).toBe("quiz");
      expect(result.code).toBeDefined();
      expect(result.code.length).toBe(6);
      expect(result.maxPlayers).toBe(8);
      expect(result.createdBy).toBe("user-1");
      expect(result.status).toBe("created");
    }).pipe(
      Effect.provide(RoomServiceLive.pipe(Layer.provide(makeRoomRepoLayer()))),
      Effect.runPromise,
    ));

  it("getByCode returns room when found", () =>
    Effect.gen(function* () {
      const roomService = yield* RoomService;
      const result = yield* roomService.getByCode("ABC123");
      expect(result.name).toBe("Found Room");
      expect(result.code).toBe("ABC123");
    }).pipe(
      Effect.provide(
        RoomServiceLive.pipe(
          Layer.provide(
            makeRoomRepoLayer([
              {
                id: "r1",
                code: "ABC123",
                name: "Found Room",
                mode: "who-am-i",
                status: "open",
                maxPlayers: 6,
                createdBy: "user-1",
                coverImageUrl: null,
                settings: { maxPlayers: 6 },
              },
            ]),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("getByCode fails when not found", () =>
    Effect.gen(function* () {
      const roomService = yield* RoomService;
      const error = yield* roomService.getByCode("NOPE").pipe(Effect.flip);
      expect(error._tag).toBe("RoomNotFoundError");
    }).pipe(
      Effect.provide(RoomServiceLive.pipe(Layer.provide(makeRoomRepoLayer()))),
      Effect.runPromise,
    ));

  it("listByUser returns only user rooms", () =>
    Effect.gen(function* () {
      const roomService = yield* RoomService;
      const result = yield* roomService.listByUser("user-1");
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe("Room A");
    }).pipe(
      Effect.provide(
        RoomServiceLive.pipe(
          Layer.provide(
            makeRoomRepoLayer([
              {
                id: "r1",
                code: "A",
                name: "Room A",
                mode: "quiz",
                status: "open",
                maxPlayers: 4,
                createdBy: "user-1",
                coverImageUrl: null,
                settings: { maxPlayers: 4 },
              },
              {
                id: "r2",
                code: "B",
                name: "Room B",
                mode: "quiz",
                status: "open",
                maxPlayers: 4,
                createdBy: "user-2",
                coverImageUrl: null,
                settings: { maxPlayers: 4 },
              },
            ]),
          ),
        ),
      ),
      Effect.runPromise,
    ));
});
