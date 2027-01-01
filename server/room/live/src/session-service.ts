import { Clock, Effect, Layer } from "effect";
import {
  SessionService,
  type SessionPack,
  type SessionStart,
} from "@partyround/server-room-contract";
import type { Room, SessionScore } from "@partyround/schema";
import { SessionRepository } from "./session-repository";

// A room made before sessions, or by a worker that did not write them yet, still plays its
// mode: its first session is opened for that game on first read.
export const startOfMode = (room: Room): SessionStart => {
  const pack = room.settings.pack;
  return { gameId: room.mode, ...(pack === undefined ? {} : { pack: { pack } }) };
};

const makeSessionService = Effect.gen(function* () {
  const repository = yield* SessionRepository;

  const start = Effect.fn("SessionService.start")(function* (room: Room, next: SessionStart) {
    const at = yield* Clock.currentTimeMillis;
    return yield* repository.open({ ...next, id: crypto.randomUUID(), roomId: room.id, at });
  });

  const current = Effect.fn("SessionService.current")(function* (room: Room) {
    const found = yield* repository.current(room.id);
    if (found !== undefined) return found;
    return yield* start(room, startOfMode(room));
  });

  const history = Effect.fn("SessionService.history")(function* (room: Room) {
    return yield* repository.byRoom(room.id);
  });

  const end = Effect.fn("SessionService.end")(function* (room: Room) {
    const session = yield* current(room);
    const at = yield* Clock.currentTimeMillis;
    const ended = yield* repository.end(session.id, at);
    return ended ?? session;
  });

  const loadPack = Effect.fn("SessionService.loadPack")(function* (room: Room, pack: SessionPack) {
    const session = yield* current(room);
    const loaded = yield* repository.setPack(session.id, pack);
    return loaded ?? { ...session, packId: pack.pack.packId, pack: pack.pack };
  });

  const recordScores = Effect.fn("SessionService.recordScores")(function* (
    room: Room,
    scores: ReadonlyArray<SessionScore>,
  ) {
    const session = yield* current(room);
    yield* repository.setScores(session.id, scores);
  });

  return SessionService.of({ current, history, start, end, loadPack, recordScores });
});

export const SessionServiceLive = Layer.effect(SessionService, makeSessionService);
