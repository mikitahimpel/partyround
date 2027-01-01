import { Effect, Layer } from "effect";
import type { Room, RoomSession } from "@partyround/schema";
import { AiQuota } from "../ai-quota";
import { RoomNotFoundError } from "../room-errors";
import { Admission, RoomGateway } from "../room-gateway";
import { RoomService } from "../room-service";
import { SessionService, type SessionStart } from "../session-service";
import { QueueService, type QueueEntry } from "../queue-service";
import { lobbyRoom } from "./fixtures";

// Keeps each update, as the real service does, so a second change sees the first. Its sessions
// name the room's game and its queue is read with the room, as the real ones are.
export const fakeRoomService = (rooms: ReadonlyArray<Room> = [lobbyRoom]) => {
  const stored = new Map(rooms.map((room) => [room.code, room]));
  const queues = new Map<string, Array<QueueEntry>>();
  const nameGame = (room: Room, gameId: Room["mode"], position: number) => {
    const current = stored.get(room.code) ?? room;
    const session = { id: `${room.id}:${position}`, gameId, position, startedAt: 0 };
    stored.set(room.code, { ...current, mode: gameId, currentSession: session });
  };
  return Layer.mergeAll(
    roomServiceOver(stored, queues),
    fakeSessionService(nameGame),
    fakeQueueService(queues),
  );
};

const roomServiceOver = (
  stored: Map<string, Room>,
  queues: ReadonlyMap<string, ReadonlyArray<QueueEntry>>,
) => {
  // A room reads with its queue once it has one, so rooms that never queued read as before.
  const withQueue = (room: Room): Room => {
    const queue = queues.get(room.id);
    return queue === undefined ? room : { ...room, queue };
  };
  // Read when it runs, not when it is built, as a database read is.
  const findRoom = (code: string) =>
    Effect.suspend(() => {
      const room = stored.get(code);
      return room ? Effect.succeed(withQueue(room)) : Effect.fail(new RoomNotFoundError({ code }));
    });
  const save = (room: Room) => {
    stored.set(room.code, room);
    return room;
  };
  return Layer.succeed(RoomService, {
    create: ({ nightIndex: _nightIndex, ...input }) =>
      Effect.sync(() => save({ ...lobbyRoom, ...input, code: "NEW123" })),
    getByCode: findRoom,
    listByUser: (userId) =>
      Effect.sync(() =>
        [...stored.values()].filter((room) => room.createdBy === userId).map(withQueue),
      ),
    update: (code, changes) =>
      Effect.map(findRoom(code), (room) => withQueue(save({ ...room, ...changes }))),
  });
};

export const fakeRoomGateway = (overrides: Partial<RoomGateway["Service"]> = {}) =>
  Layer.succeed(RoomGateway, {
    admission: () => Effect.succeed(Admission.Admitted()),
    revokeDisplay: () => Effect.void,
    lineup: () => Effect.succeed({ players: 0, phase: "Lobby" }),
    loadPack: () => Effect.void,
    startSession: () => Effect.void,
    endSession: () => Effect.void,
    steer: () => Effect.void,
    ...overrides,
  });

export const fakeAiQuota = (overrides: Partial<AiQuota["Service"]> = {}) =>
  Layer.succeed(AiQuota, { consume: () => Effect.void, ...overrides });

const FAKE_SESSION_TIME = 0;

// Keeps each room's sessions in memory, first to last, as the real service does. `onStart`
// hears the game each new session plays and its place in the room.
export const fakeSessionService = (
  onStart: (room: Room, gameId: Room["mode"], position: number) => void = () => undefined,
) => {
  const byRoom = new Map<string, Array<RoomSession>>();
  const sessionsOf = (room: Room) => byRoom.get(room.id) ?? [];
  const open = (room: Room, start: SessionStart) => {
    const played = sessionsOf(room).map((session) =>
      session.endedAt === undefined ? { ...session, endedAt: FAKE_SESSION_TIME } : session,
    );
    const session: RoomSession = {
      id: `${room.id}:${played.length}`,
      roomId: room.id,
      position: played.length,
      gameId: start.gameId,
      ...(start.pack === undefined
        ? {}
        : { packId: start.pack.pack.packId, pack: start.pack.pack }),
      ...(start.nightIndex === undefined ? {} : { nightIndex: start.nightIndex }),
      startedAt: FAKE_SESSION_TIME,
    };
    byRoom.set(room.id, [...played, session]);
    onStart(room, start.gameId, session.position);
    return session;
  };
  const current = (room: Room) => sessionsOf(room).at(-1) ?? open(room, { gameId: room.mode });
  const replaceCurrent = (room: Room, session: RoomSession) => {
    byRoom.set(room.id, [...sessionsOf(room).slice(0, -1), session]);
    return session;
  };
  return Layer.succeed(SessionService, {
    current: (room) => Effect.sync(() => current(room)),
    history: (room) => Effect.sync(() => sessionsOf(room)),
    start: (room, start) => Effect.sync(() => open(room, start)),
    end: (room) =>
      Effect.sync(() => replaceCurrent(room, { ...current(room), endedAt: FAKE_SESSION_TIME })),
    recordScores: (room, scores) =>
      Effect.sync(() => void replaceCurrent(room, { ...current(room), scores })),
    loadPack: (room, { pack }) =>
      Effect.sync(() => replaceCurrent(room, { ...current(room), packId: pack.packId, pack })),
  });
};

// Keeps each room's queue in memory, first to last.
export const fakeQueueService = (byRoom = new Map<string, Array<QueueEntry>>()) => {
  const queueOf = (room: Room) => byRoom.get(room.id) ?? [];
  let added = 0;
  return Layer.succeed(QueueService, {
    list: (room) => Effect.sync(() => queueOf(room)),
    add: (room, request) =>
      Effect.sync(() => {
        added += 1;
        const entry: QueueEntry = { ...request, id: `queued-${added}` };
        byRoom.set(room.id, [...queueOf(room), entry]);
        return entry;
      }),
    remove: (room, id) =>
      Effect.sync(
        () =>
          void byRoom.set(
            room.id,
            queueOf(room).filter((entry) => entry.id !== id),
          ),
      ),
    reorder: (room, ids) =>
      Effect.sync(() => {
        const queued = queueOf(room);
        const named = ids.flatMap((id) => queued.filter((entry) => entry.id === id));
        const ordered = [...named, ...queued.filter((entry) => !ids.includes(entry.id))];
        byRoom.set(room.id, ordered);
        return ordered;
      }),
    takeNext: (room) =>
      Effect.sync(() => {
        const [first, ...rest] = queueOf(room);
        byRoom.set(room.id, rest);
        return first;
      }),
  });
};
