import { Context, Effect, Layer, Option } from "effect";
import type { PackBody, RoundSettingsBody } from "@partyround/games";
import type { Pack, GameNight } from "@partyround/protocol";
import {
  currentGame,
  noPlan,
  transitionPlan,
  type NightPlan,
  type PlanEvent,
  type PlannedGame,
  type Room,
  type RoomPlan,
} from "@partyround/schema";
import { RoomGateway, RoomService } from "../room";
import { GameNightService } from "./game-night-service";
import { LibraryRejectedError } from "./library-errors";
import { PackService } from "./pack-service";

// Signal seats at most 12, the smallest cap of the games a night can switch between.
const NIGHT_MAX_PLAYERS = 12;

const bodyOf = (pack: Pack): PackBody => pack;

const advancePlan = (plan: RoomPlan, event: PlanEvent) =>
  Effect.fromResult(transitionPlan(plan, event)).pipe(
    Effect.mapError((error) => new LibraryRejectedError({ message: error.message })),
  );

// A night edited after it started may no longer match the room's plan; its settings then wait.
const roundSettings = (
  night: GameNight | undefined,
  index: number,
  game: PlannedGame,
): RoundSettingsBody | undefined => {
  const round = night?.rounds[index];
  return round !== undefined && round.packId === game.packId ? round : undefined;
};

export class RoomPlanService extends Context.Service<RoomPlanService>()("RoomPlanService", {
  make: Effect.gen(function* () {
    const rooms = yield* RoomService;
    const gateway = yield* RoomGateway;
    const packs = yield* PackService;
    const nights = yield* GameNightService;

    const planOf = Effect.fn("RoomPlanService.planOf")(function* (
      ownerId: string,
      night: GameNight,
    ) {
      const games = yield* Effect.forEach(night.rounds, (round) =>
        packs.get(ownerId, round.packId).pipe(
          Effect.map((pack) => ({
            gameId: round.gameId,
            packId: pack.id,
            packTitle: pack.title,
          })),
        ),
      );
      return { gameNightId: night.id, title: night.title, games } satisfies NightPlan;
    });

    const loadInto = Effect.fn("RoomPlanService.loadInto")(function* (
      room: Room,
      mode: Room["mode"],
      pack: Pack,
      round: RoundSettingsBody | undefined,
      switching: boolean,
    ) {
      const request = {
        opening: { mode, settings: room.settings },
        pack: bodyOf(pack),
        ...(round === undefined ? {} : { round }),
      };
      if (switching) return yield* gateway.switchGame(room.code, request);
      return yield* gateway.loadPack(room.code, request);
    });

    const nightOf = (ownerId: string, plan: RoomPlan) =>
      plan._tag === "NoPlan"
        ? Effect.undefined
        : nights.get(ownerId, plan.night.gameNightId).pipe(Effect.orElseSucceed(() => undefined));

    const start = Effect.fn("RoomPlanService.start")(function* (ownerId: string, nightId: string) {
      const night = yield* nights.get(ownerId, nightId);
      const plan = yield* advancePlan(noPlan, {
        _tag: "Begin",
        night: yield* planOf(ownerId, night),
      });
      const first = Option.getOrThrow(currentGame(plan));
      const settings = { maxPlayers: NIGHT_MAX_PLAYERS };
      const created = yield* rooms.create({
        name: night.title,
        mode: first.gameId,
        settings,
        createdBy: ownerId,
      });
      const room = yield* rooms.update(created.code, { plan });
      const pack = yield* packs.get(ownerId, first.packId);
      yield* loadInto(room, first.gameId, pack, roundSettings(night, 0, first), false);
      return room;
    });

    // The room is told which game comes next before the table hears of the switch, so every
    // client that reloads the room finds the new game.
    const next = Effect.fn("RoomPlanService.next")(function* (ownerId: string, room: Room) {
      const plan = yield* advancePlan(room.plan ?? noPlan, { _tag: "Advance" });
      if (plan._tag !== "Playing") return yield* rooms.update(room.code, { plan });
      const game = Option.getOrThrow(currentGame(plan));
      const pack = yield* packs.get(ownerId, game.packId);
      const night = yield* nightOf(ownerId, plan);
      const updated = yield* rooms.update(room.code, { plan, mode: game.gameId });
      yield* loadInto(updated, game.gameId, pack, roundSettings(night, plan.index, game), true);
      return updated;
    });

    const loadPack = Effect.fn("RoomPlanService.loadPack")(function* (
      ownerId: string,
      room: Room,
      packId: string,
    ) {
      const pack = yield* packs.get(ownerId, packId);
      if (pack.gameId !== room.mode) {
        const message = `This room plays ${room.mode}; "${pack.title}" is a ${pack.gameId} pack`;
        return yield* new LibraryRejectedError({ message });
      }
      yield* loadInto(room, room.mode, pack, undefined, false);
    });

    return { start, next, loadPack };
  }),
}) {
  static readonly layer = Layer.effect(RoomPlanService, RoomPlanService.make);
}
