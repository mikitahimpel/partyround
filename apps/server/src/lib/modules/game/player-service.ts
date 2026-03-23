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

export const PlayerServiceLive = Layer.effect(
  PlayerService,
  Effect.gen(function* () {
    const repository = yield* PlayerRepository;

    return {
      create: ({ userId, isAdmin }) =>
        repository.insert({ userId, isAdmin, status: "not-ready" }),

      getAll: () => repository.findAll(),

      getByUserId: (userId) => repository.findByUserId(userId),

      updateStatus: ({ userId, status }) =>
        repository.updateStatus(userId, status),

      remove: (userId) => repository.remove(userId),
    };
  }),
);
