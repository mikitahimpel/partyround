import { Effect, Layer } from "effect";
import type { Room, RoomSession } from "@partyround/schema";
import type { JudgeRequest, JudgeVerdict } from "@partyround/game-sdk";
import { AiQuota } from "../ai-quota";
import { AnswerJudge } from "../answer-judge";
import { RoomNotFoundError } from "../room-errors";
import { Admission, RoomGateway } from "../room-gateway";
import { RoomService } from "../room-service";
import { SessionService, type SessionStart } from "../session-service";
import { lobbyRoom } from "./fixtures";

// Keeps each update, as the real service does, so a second change sees the first.
export const fakeRoomService = (rooms: ReadonlyArray<Room> = [lobbyRoom]) => {
  const stored = new Map(rooms.map((room) => [room.code, room]));
  const findRoom = (code: string) => {
    const room = stored.get(code);
    return room ? Effect.succeed(room) : Effect.fail(new RoomNotFoundError({ code }));
  };
  const save = (room: Room) => {
    stored.set(room.code, room);
    return room;
  };
  return Layer.succeed(RoomService, {
    create: (input) => Effect.sync(() => save({ ...lobbyRoom, ...input, code: "NEW123" })),
    getByCode: findRoom,
    listByUser: (userId) =>
      Effect.sync(() => [...stored.values()].filter((room) => room.createdBy === userId)),
    update: (code, changes) => Effect.map(findRoom(code), (room) => save({ ...room, ...changes })),
  });
};

export const fakeRoomGateway = (overrides: Partial<RoomGateway["Service"]> = {}) =>
  Layer.succeed(RoomGateway, {
    admission: () => Effect.succeed(Admission.Admitted()),
    revokeDisplay: () => Effect.void,
    loadPack: () => Effect.void,
    switchGame: () => Effect.void,
    steer: () => Effect.void,
    ...overrides,
  });

export const fakeAiQuota = (overrides: Partial<AiQuota["Service"]> = {}) =>
  Layer.succeed(AiQuota, { consume: () => Effect.void, ...overrides });

/** A judge that gives `verdict` to every answer and keeps the requests it was asked. */
export const fakeAnswerJudge = (verdict: JudgeVerdict = "unsure") => {
  const asked: Array<{ readonly request: JudgeRequest; readonly ownerId: string }> = [];
  const layer = Layer.succeed(AnswerJudge, {
    judge: (request, ownerId) =>
      Effect.sync(() => {
        asked.push({ request, ownerId });
        return verdict;
      }),
  });
  return { layer, asked };
};

const FAKE_SESSION_TIME = 0;

// Keeps each room's sessions in memory, first to last, as the real service does.
export const fakeSessionService = () => {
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
    loadPack: (room, { pack }) =>
      Effect.sync(() => replaceCurrent(room, { ...current(room), packId: pack.packId, pack })),
  });
};
