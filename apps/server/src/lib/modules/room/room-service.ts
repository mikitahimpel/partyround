import { Context, Effect, Layer } from "effect";
import type { Room, GameModeId, RoomSettings } from "@party-games/schema";
import type { room } from "@party-games/db/schema/room";
import { DatabaseError } from "../../core";
import { RoomNotFoundError } from "./room-errors";
import { RoomRepository } from "./room-repository";

type RoomRow = typeof room.$inferSelect;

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

const mapRow = (row: RoomRow): Room => ({
  id: row.id,
  code: row.code,
  name: row.name,
  mode: row.mode as GameModeId,
  status: row.status as Room["status"],
  maxPlayers: row.maxPlayers,
  createdBy: row.createdBy,
  coverImageUrl: row.coverImageUrl ?? null,
  settings: (row.settings as RoomSettings) ?? { maxPlayers: row.maxPlayers },
});

export const RoomServiceLive = Layer.effect(
  RoomService,
  Effect.gen(function* () {
    const repository = yield* RoomRepository;

    return {
      create: ({ name, mode, settings, createdBy }) =>
        Effect.gen(function* () {
          const now = new Date();
          const row = yield* repository.insert({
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
          return mapRow(row);
        }),

      getByCode: (code) =>
        Effect.gen(function* () {
          const row = yield* repository.findByCode(code);
          if (!row) return yield* Effect.fail(new RoomNotFoundError({ code }));
          return mapRow(row);
        }),

      listByUser: (userId) =>
        Effect.map(repository.findByCreatedBy(userId), (rows) => rows.map(mapRow)),

      update: (code, values) =>
        Effect.gen(function* () {
          const updateData: Record<string, unknown> = {};
          if (values.name !== undefined) updateData.name = values.name;
          if (values.status !== undefined) updateData.status = values.status;
          if (values.settings !== undefined)
            updateData.settings = JSON.parse(JSON.stringify(values.settings));

          const row = yield* repository.update(code, updateData as any);
          if (!row) return yield* Effect.fail(new RoomNotFoundError({ code }));
          return mapRow(row);
        }),
    };
  }),
);
