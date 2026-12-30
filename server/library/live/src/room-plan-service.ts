import { Effect, Layer, Option } from "effect";
import {
  GameNightService,
  LibraryRejectedError,
  PackService,
  RoomPlanService,
} from "@partyround/server-library-contract";
import { contentFor, type PackBody, type RoundSettingsBody } from "@partyround/games";
import type { Pack, GameNight } from "@partyround/protocol-library";
import {
  currentGame,
  noPlan,
  PlanEvent,
  transitionPlan,
  type NightPlan,
  type PlannedGame,
  type Room,
  type RoomPack,
  type RoomPlan,
} from "@partyround/schema";
import { MAX_PLAYERS as BOARD_MAX_PLAYERS } from "@partyround/game-board";
import { RoomGateway, RoomService, type NightMove } from "@partyround/server-room-contract";

// A night can switch to any game, so its room seats no more than the tightest of them: a board
// game's contestants and its host.
const NIGHT_MAX_PLAYERS = BOARD_MAX_PLAYERS;

const bodyOf = (pack: Pack): PackBody => pack;

const roomPackOf = (pack: Pack): RoomPack => {
  const summary = contentFor(pack.gameId).summarize(pack.content);
  return {
    packId: pack.id,
    title: pack.title,
    count: summary.count,
    unit: summary.unit,
    language: pack.language,
  };
};

const ADVANCE = PlanEvent.cases.Advance.make({});
const BACK = PlanEvent.cases.Back.make({});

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

export const RoomPlanServiceLive = Layer.effect(
  RoomPlanService,
  Effect.gen(function* () {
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
      move: NightMove | undefined,
    ) {
      // The room keeps the pack's name with its settings, and tells the players in the lobby.
      const settings = { ...room.settings, pack: roomPackOf(pack) };
      const request = {
        opening: { mode, settings },
        pack: bodyOf(pack),
        ...(round === undefined ? {} : { round }),
        ...(move === undefined ? {} : { move }),
      };
      if (move !== undefined) yield* gateway.switchGame(room.code, request);
      else yield* gateway.loadPack(room.code, request);
      return yield* rooms.update(room.code, { settings });
    });

    const nightOf = (ownerId: string, plan: RoomPlan) =>
      plan._tag === "NoPlan"
        ? Effect.undefined
        : nights.get(ownerId, plan.night.gameNightId).pipe(Effect.orElseSucceed(() => undefined));

    const start = Effect.fn("RoomPlanService.start")(function* (ownerId: string, nightId: string) {
      const night = yield* nights.get(ownerId, nightId);
      const begin = PlanEvent.cases.Begin.make({ night: yield* planOf(ownerId, night) });
      const plan = yield* advancePlan(noPlan, begin);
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
      return yield* loadInto(room, first.gameId, pack, roundSettings(night, 0, first), undefined);
    });

    // The room is told which game comes next before the table hears of the switch, so every
    // client that reloads the room finds the new game. Finishing the night switches nothing: the
    // last game stays on the table, and stepping back from the finished night reopens it.
    const move = Effect.fn("RoomPlanService.move")(function* (
      ownerId: string,
      room: Room,
      event: PlanEvent,
    ) {
      const before = room.plan ?? noPlan;
      const plan = yield* advancePlan(before, event);
      if (plan._tag !== "Playing" || before._tag !== "Playing") {
        return yield* rooms.update(room.code, { plan });
      }
      const game = Option.getOrThrow(currentGame(plan));
      const pack = yield* packs.get(ownerId, game.packId);
      const night = yield* nightOf(ownerId, plan);
      const updated = yield* rooms.update(room.code, { plan, mode: game.gameId });
      const round = roundSettings(night, plan.index, game);
      const shift = { leaving: before.index, entering: plan.index };
      return yield* loadInto(updated, game.gameId, pack, round, shift);
    });

    const next = (ownerId: string, room: Room) => move(ownerId, room, ADVANCE);
    const previous = (ownerId: string, room: Room) => move(ownerId, room, BACK);

    const loadPack = Effect.fn("RoomPlanService.loadPack")(function* (
      ownerId: string,
      room: Room,
      packId: string,
      round?: RoundSettingsBody,
    ) {
      const pack = yield* packs.get(ownerId, packId);
      if (pack.gameId !== room.mode) {
        const message = `This room plays ${room.mode}; "${pack.title}" is a ${pack.gameId} pack`;
        return yield* new LibraryRejectedError({ message });
      }
      yield* loadInto(room, room.mode, pack, round, undefined);
    });

    return RoomPlanService.of({ start, next, previous, loadPack });
  }),
);
