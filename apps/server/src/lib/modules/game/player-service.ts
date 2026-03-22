import { Context, Effect, Layer } from "effect";
import type { Player, PlayerStatus } from "@party-games/schema";
import { DatabaseError } from "../../core";
import { PlayerRepository } from "./player-repository";

export class PlayerService extends Context.Tag("PlayerService")<
  PlayerService,
  {
    readonly create: (args: {
      userId: string;
      isAdmin: boolean;
    }) => Effect.Effect<Player, DatabaseError>;
    readonly getAll: () => Effect.Effect<ReadonlyArray<Player>, DatabaseError>;
    readonly getByUserId: (userId: string) => Effect.Effect<Player | undefined, DatabaseError>;
    readonly updateStatus: (args: {
      userId: string;
      status: PlayerStatus;
    }) => Effect.Effect<Player, DatabaseError>;
    readonly remove: (userId: string) => Effect.Effect<void, DatabaseError>;
  }
>() {}

const mapRow = (row: any): Player => ({
  userId: row.userId,
  isAdmin: Boolean(row.isAdmin),
  status: row.status as PlayerStatus,
});

export const PlayerServiceLive = Layer.effect(
  PlayerService,
  Effect.gen(function* () {
    const repository = yield* PlayerRepository;

    return {
      create: ({ userId, isAdmin }) =>
        Effect.map(repository.insert({ userId, isAdmin, status: "not-ready" }), mapRow),

      getAll: () => Effect.map(repository.findAll(), (rows) => rows.map(mapRow)),

      getByUserId: (userId) =>
        Effect.map(repository.findByUserId(userId), (row) => (row ? mapRow(row) : undefined)),

      updateStatus: ({ userId, status }) =>
        Effect.map(repository.updateStatus(userId, status), mapRow),

      remove: (userId) => repository.remove(userId),
    };
  }),
);
