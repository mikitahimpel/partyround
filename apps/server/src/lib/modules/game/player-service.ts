import { Context, Effect, Layer } from "effect";
import type { Player, PlayerStatus } from "@partyround/schema";
import { DatabaseError } from "../../core";
import { PlayerRepository, type PlayerRow } from "./player-repository";
import { UserNameLookup } from "../user";

export class PlayerService extends Context.Tag("PlayerService")<
  PlayerService,
  {
    readonly create: (args: {
      userId: string;
      displayName?: string;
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
    const names = yield* UserNameLookup;

    const enrichOne = (row: PlayerRow): Effect.Effect<Player, DatabaseError> =>
      row.displayName
        ? Effect.succeed({ ...row, displayName: row.displayName })
        : Effect.map(
            names.getName(row.userId).pipe(Effect.catchAll(() => Effect.succeed(row.userId))),
            (displayName) => ({ ...row, displayName }),
          );

    const enrichMany = (
      rows: ReadonlyArray<PlayerRow>,
    ): Effect.Effect<ReadonlyArray<Player>, DatabaseError> =>
      Effect.map(
        names
          .getNames(rows.map((row) => row.userId))
          .pipe(Effect.catchAll(() => Effect.succeed(new Map<string, string>()))),
        (map) =>
          rows.map((row) => ({
            ...row,
            displayName: row.displayName ?? map.get(row.userId) ?? row.userId,
          })),
      );

    return {
      create: ({ userId, displayName, isAdmin }) =>
        Effect.flatMap(
          repository.insert({ userId, displayName, isAdmin, status: "not-ready" }),
          enrichOne,
        ),

      getAll: () => Effect.flatMap(repository.findAll(), enrichMany),

      getByUserId: (userId) =>
        Effect.flatMap(repository.findByUserId(userId), (row) =>
          row ? enrichOne(row) : Effect.succeed(undefined),
        ),

      updateStatus: ({ userId, status }) =>
        Effect.flatMap(repository.updateStatus(userId, status), enrichOne),

      remove: (userId) => repository.remove(userId),
    };
  }),
);
