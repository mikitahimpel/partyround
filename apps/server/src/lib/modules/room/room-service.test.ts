import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { RoomService, RoomServiceLive } from "./room-service";
import { RoomRepository } from "./room-repository";

const storedRooms: any[] = [];

const MockRoomRepository = Layer.succeed(RoomRepository, {
  insert: (values) => {
    storedRooms.push(values);
    return Effect.succeed(values as any);
  },
  findByCode: (code) => Effect.succeed(storedRooms.find((r) => r.code === code)),
  findByCreatedBy: (userId) => Effect.succeed(storedRooms.filter((r) => r.createdBy === userId)),
  update: (code, values) => {
    const idx = storedRooms.findIndex((r) => r.code === code);
    if (idx === -1) return Effect.succeed(undefined);
    storedRooms[idx] = { ...storedRooms[idx], ...values };
    return Effect.succeed(storedRooms[idx] as any);
  },
});

const TestLayer = RoomServiceLive.pipe(Layer.provide(MockRoomRepository));

describe("RoomService", () => {
  test("create returns a room with generated code", async () => {
    storedRooms.length = 0;
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const roomService = yield* RoomService;
        return yield* roomService.create({
          name: "Test Room",
          mode: "quiz",
          settings: { maxPlayers: 8 },
          createdBy: "user-1",
        });
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result.name).toBe("Test Room");
    expect(result.mode).toBe("quiz");
    expect(result.code).toBeDefined();
    expect(result.code.length).toBe(6);
    expect(result.maxPlayers).toBe(8);
    expect(result.createdBy).toBe("user-1");
    expect(result.status).toBe("created");
  });

  test("getByCode returns room when found", async () => {
    storedRooms.length = 0;
    storedRooms.push({
      id: "r1",
      code: "ABC123",
      name: "Found Room",
      mode: "who-am-i",
      status: "open",
      maxPlayers: 6,
      createdBy: "user-1",
      coverImageUrl: null,
      settings: { maxPlayers: 6 },
    });

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const roomService = yield* RoomService;
        return yield* roomService.getByCode("ABC123");
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result.name).toBe("Found Room");
    expect(result.code).toBe("ABC123");
  });

  test("getByCode fails when not found", async () => {
    storedRooms.length = 0;

    const error = await Effect.runPromise(
      Effect.gen(function* () {
        const roomService = yield* RoomService;
        return yield* roomService.getByCode("NOPE");
      }).pipe(Effect.provide(TestLayer), Effect.flip),
    );

    expect(error._tag).toBe("RoomNotFoundError");
  });

  test("listByUser returns only user rooms", async () => {
    storedRooms.length = 0;
    storedRooms.push(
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
    );

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const roomService = yield* RoomService;
        return yield* roomService.listByUser("user-1");
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Room A");
  });
});
