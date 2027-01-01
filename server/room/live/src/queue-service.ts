import { Clock, Effect, Layer } from "effect";
import { QueueService, type QueueRequest } from "@partyround/server-room-contract";
import type { Room } from "@partyround/schema";
import { QueueRepository } from "./queue-repository";

const makeQueueService = Effect.gen(function* () {
  const repository = yield* QueueRepository;

  const list = Effect.fn("QueueService.list")(function* (room: Room) {
    return yield* repository.list(room.id);
  });

  const add = Effect.fn("QueueService.add")(function* (room: Room, request: QueueRequest) {
    const at = yield* Clock.currentTimeMillis;
    const id = crypto.randomUUID();
    const added = yield* repository.add({ ...request, id, roomId: room.id, at });
    return added ?? { id, gameId: request.gameId };
  });

  const remove = Effect.fn("QueueService.remove")(function* (room: Room, id: string) {
    yield* repository.remove(room.id, id);
  });

  const reorder = Effect.fn("QueueService.reorder")(function* (
    room: Room,
    ids: ReadonlyArray<string>,
  ) {
    return yield* repository.reorder(room.id, ids);
  });

  const takeNext = Effect.fn("QueueService.takeNext")(function* (room: Room) {
    const [next] = yield* repository.list(room.id);
    if (next === undefined) return undefined;
    yield* repository.remove(room.id, next.id);
    return next;
  });

  return QueueService.of({ list, add, remove, reorder, takeNext });
});

export const QueueServiceLive = Layer.effect(QueueService, makeQueueService);
