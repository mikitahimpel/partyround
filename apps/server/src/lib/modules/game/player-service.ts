import { Context, Effect, Layer } from "effect";
import type { Player, PlayerStatus } from "@partyround/schema";
import { PlayerRepository, type PlayerRow } from "./player-repository";
import { UserNameLookup } from "../user";

export type PlayerCreate = {
  readonly userId: string;
  readonly displayName?: string;
  readonly isAdmin: boolean;
};

export type PlayerStatusUpdate = {
  readonly userId: string;
  readonly status: PlayerStatus;
};

const NO_NAMES: ReadonlyMap<string, string> = new Map();

const withDisplayName = (row: PlayerRow, displayName: string): Player => ({
  userId: row.userId,
  isAdmin: row.isAdmin,
  status: row.status,
  displayName,
});

export class PlayerService extends Context.Service<PlayerService>()("PlayerService", {
  make: Effect.gen(function* () {
    const repository = yield* PlayerRepository;
    const names = yield* UserNameLookup;

    const enrichOne = Effect.fnUntraced(function* (row: PlayerRow) {
      if (row.displayName) return withDisplayName(row, row.displayName);
      const displayName = yield* names
        .getName(row.userId)
        .pipe(Effect.catch(() => Effect.succeed(row.userId)));
      return withDisplayName(row, displayName);
    });

    const enrichMany = Effect.fnUntraced(function* (rows: ReadonlyArray<PlayerRow>) {
      const userIds = rows.map((row) => row.userId);
      const found = yield* names
        .getNames(userIds)
        .pipe(Effect.catch(() => Effect.succeed(NO_NAMES)));
      return rows.map((row) =>
        withDisplayName(row, row.displayName ?? found.get(row.userId) ?? row.userId),
      );
    });

    const create = Effect.fn("PlayerService.create")(function* (player: PlayerCreate) {
      const row = yield* repository.insert({ ...player, status: "not-ready" });
      return yield* enrichOne(row);
    });

    const getAll = Effect.fn("PlayerService.getAll")(function* () {
      return yield* enrichMany(yield* repository.findAll());
    });

    const getByUserId = Effect.fn("PlayerService.getByUserId")(function* (userId: string) {
      const row = yield* repository.findByUserId(userId);
      if (!row) return undefined;
      return yield* enrichOne(row);
    });

    const updateStatus = Effect.fn("PlayerService.updateStatus")(function* (
      update: PlayerStatusUpdate,
    ) {
      const row = yield* repository.updateStatus(update.userId, update.status);
      return yield* enrichOne(row);
    });

    const remove = Effect.fn("PlayerService.remove")(function* (userId: string) {
      yield* repository.remove(userId);
    });

    return { create, getAll, getByUserId, updateStatus, remove };
  }),
}) {
  static readonly layer = Layer.effect(PlayerService, PlayerService.make);
}
