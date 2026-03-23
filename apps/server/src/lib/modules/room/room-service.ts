import { Context, Effect, Layer } from "effect";
import type { Room, GameModeId, RoomSettings } from "@party-games/schema";
import { DatabaseError } from "../../core";
import { RoomNotFoundError } from "./room-errors";
import { RoomRepository } from "./room-repository";

const generateRoomCode = (): string => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
};

export class RoomService extends Context.Tag("RoomService")<
  RoomService,
  {
    readonly create: (args: {
      name: string;
      mode: GameModeId;
      settings: RoomSettings;
      createdBy: string;
    }) => Effect.Effect<Room, DatabaseError>;
    readonly getByCode: (code: string) => Effect.Effect<Room, RoomNotFoundError | DatabaseError>;
    readonly listByUser: (userId: string) => Effect.Effect<ReadonlyArray<Room>, DatabaseError>;
    readonly update: (
      code: string,
      values: { name?: string; status?: Room["status"]; settings?: RoomSettings },
    ) => Effect.Effect<Room, RoomNotFoundError | DatabaseError>;
  }
>() {}

export const RoomServiceLive = Layer.effect(
  RoomService,
  Effect.gen(function* () {
    const repository = yield* RoomRepository;

    return {
      create: ({ name, mode, settings, createdBy }) =>
        Effect.gen(function* () {
          const now = new Date();
          return yield* repository.insert({
            id: crypto.randomUUID(),
            code: generateRoomCode(),
            name,
            mode,
            status: "created",
            maxPlayers: settings.maxPlayers,
            createdBy,
            coverImageUrl: null,
            settings: JSON.parse(JSON.stringify(settings)),
            createdAt: now,
            updatedAt: now,
          });
        }),

      getByCode: (code) =>
        Effect.gen(function* () {
          const room = yield* repository.findByCode(code);
          if (!room) return yield* Effect.fail(new RoomNotFoundError({ code }));
          return room;
        }),

      listByUser: (userId) => repository.findByCreatedBy(userId),

      update: (code, values) =>
        Effect.gen(function* () {
          const room = yield* repository.update(code, {
            ...(values.name !== undefined && { name: values.name }),
            ...(values.status !== undefined && { status: values.status }),
            ...(values.settings !== undefined && {
              settings: JSON.parse(JSON.stringify(values.settings)),
            }),
          });
          if (!room) return yield* Effect.fail(new RoomNotFoundError({ code }));
          return room;
        }),
    };
  }),
);
