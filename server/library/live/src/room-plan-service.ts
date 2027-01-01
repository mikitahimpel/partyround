import { Effect, Layer, Option } from "effect";
import {
  GameNightService,
  LibraryRejectedError,
  PackService,
  RoomPlanService,
  type SessionRequest,
} from "@partyround/server-library-contract";
import { contentFor, rulebookFor, type PackBody, type RoundSettingsBody } from "@partyround/games";
import type { Pack, GameNight } from "@partyround/protocol-library";
import {
  currentGame,
  isSessionOver,
  noPlan,
  PlanEvent,
  transitionPlan,
  type GameModeId,
  type NightPlan,
  type PlannedGame,
  type Room,
  type RoomPack,
  type RoomPlan,
  type RoomSettings,
} from "@partyround/schema";
import { MAX_PLAYERS as BOARD_MAX_PLAYERS } from "@partyround/game-board";
import {
  RoomGateway,
  RoomPackRefusedError,
  RoomService,
  QueueService,
  SessionService,
  type Lineup,
  type NightMove,
} from "@partyround/server-room-contract";
import { QuestionIndex } from "@partyround/server-ai-contract";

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

// The room names the pack waiting for its game; a game started without one names none.
const settingsWith = (room: Room, pack: Pack | undefined): RoomSettings => {
  const { pack: _previous, ...settings } = room.settings;
  return pack === undefined ? settings : { ...settings, pack: roomPackOf(pack) };
};

const isMidGame = (lineup: Lineup) => lineup.phase === "Playing" || lineup.phase === "Starting";

// A game that seats fewer players than are at the table is refused before anything changes.
const ensureSeats = (gameId: GameModeId, lineup: Lineup) => {
  const max = rulebookFor(gameId).players.max;
  if (lineup.players <= max) return Effect.void;
  const message = `${gameId} seats at most ${max} players; ${lineup.players} are in the room`;
  return Effect.fail(new RoomPackRefusedError({ message }));
};

const ensureBetweenGames = (lineup: Lineup) =>
  isMidGame(lineup)
    ? Effect.fail(new RoomPackRefusedError({ message: "Finish the game on the table first" }))
    : Effect.void;

/** A game the room moves on to: its pack, and where it sits in the room's night. */
type NextGame = {
  readonly gameId: GameModeId;
  readonly pack?: Pack;
  readonly round?: RoundSettingsBody;
  readonly nightIndex?: number;
  readonly move?: NightMove;
};

const packOf = (pack: Pack, round: RoundSettingsBody | undefined) => ({
  pack: roomPackOf(pack),
  ...(round === undefined ? {} : { round }),
});

export const RoomPlanServiceLive = Layer.effect(
  RoomPlanService,
  Effect.gen(function* () {
    const rooms = yield* RoomService;
    const sessions = yield* SessionService;
    const queue = yield* QueueService;
    const gateway = yield* RoomGateway;
    const packs = yield* PackService;
    const nights = yield* GameNightService;
    const questionIndex = yield* QuestionIndex;

    // A pack loaded into a room is what the group plays, built-in packs included.
    const rememberPlayed = (room: Room, pack: Pack) =>
      questionIndex.record(
        { ownerId: room.createdBy, roomId: room.id },
        contentFor(pack.gameId).questionsOf(pack.content),
        "played",
      );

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

    // The pack waits in the lobby of the game on the table; the room keeps its name for the
    // lobby, and the session keeps it with its round.
    const loadInto = Effect.fn("RoomPlanService.loadInto")(function* (
      room: Room,
      pack: Pack,
      round: RoundSettingsBody | undefined,
    ) {
      const settings = settingsWith(room, pack);
      const request = {
        opening: { mode: room.mode, settings },
        pack: bodyOf(pack),
        ...(round === undefined ? {} : { round }),
      };
      yield* gateway.loadPack(room.code, request);
      yield* sessions.loadPack(room, packOf(pack, round));
      yield* rememberPlayed(room, pack);
      return yield* rooms.update(room.code, { settings });
    });

    // D1 names the next game before the table hears of it, so every client that reloads the
    // room on `Switched` finds that game.
    const startGame = Effect.fn("RoomPlanService.startGame")(function* (
      room: Room,
      next: NextGame,
    ) {
      const settings = settingsWith(room, next.pack);
      const session = yield* sessions.start(room, {
        gameId: next.gameId,
        ...(next.pack === undefined ? {} : { pack: packOf(next.pack, next.round) }),
        ...(next.nightIndex === undefined ? {} : { nightIndex: next.nightIndex }),
      });
      const updated = yield* rooms.update(room.code, { settings });
      yield* gateway.startSession(room.code, {
        opening: { mode: next.gameId, settings },
        ...(next.pack === undefined ? {} : { pack: bodyOf(next.pack) }),
        ...(next.round === undefined ? {} : { round: next.round }),
        ...(next.move === undefined ? {} : { move: next.move }),
      });
      if (next.pack !== undefined) yield* rememberPlayed(updated, next.pack);
      return { room: updated, session };
    });

    const nightOf = (ownerId: string, plan: RoomPlan) =>
      plan._tag === "NoPlan"
        ? Effect.undefined
        : nights.get(ownerId, plan.night.gameNightId).pipe(Effect.orElseSucceed(() => undefined));

    const packFor = Effect.fn("RoomPlanService.packFor")(function* (
      ownerId: string,
      gameId: GameModeId,
      packId: string | undefined,
    ) {
      if (packId === undefined) return undefined;
      const pack = yield* packs.get(ownerId, packId);
      if (pack.gameId !== gameId) {
        const message = `"${pack.title}" is a ${pack.gameId} pack, not ${gameId}`;
        return yield* new LibraryRejectedError({ message });
      }
      return pack;
    });

    // The first game in the room's queue starts; it leaves the queue only once it has.
    const startNext = Effect.fn("RoomPlanService.startNext")(function* (
      ownerId: string,
      room: Room,
    ) {
      const [first] = yield* queue.list(room);
      if (first === undefined) {
        return yield* new LibraryRejectedError({ message: "The room has no game queued" });
      }
      const pack = yield* packFor(ownerId, first.gameId, first.packId);
      yield* ensureSeats(first.gameId, yield* gateway.lineup(room.code));
      const started = yield* startGame(room, {
        gameId: first.gameId,
        ...(pack === undefined ? {} : { pack }),
        ...(first.round === undefined ? {} : { round: first.round }),
      });
      yield* queue.remove(room, first.id);
      return started.session;
    });

    const queueGame = Effect.fn("RoomPlanService.queueGame")(function* (
      ownerId: string,
      room: Room,
      request: SessionRequest,
    ) {
      yield* packFor(ownerId, request.gameId, request.packId);
      return yield* queue.add(room, request);
    });

    // A saved game night opens as what it always meant: a room with its games queued, the first
    // one started.
    const start = Effect.fn("RoomPlanService.start")(function* (ownerId: string, nightId: string) {
      const night = yield* nights.get(ownerId, nightId);
      const created = yield* rooms.create({
        name: night.title,
        settings: { maxPlayers: NIGHT_MAX_PLAYERS },
        createdBy: ownerId,
      });
      for (const round of night.rounds) {
        yield* queueGame(ownerId, created, {
          gameId: round.gameId,
          packId: round.packId,
          round,
        });
      }
      yield* startNext(ownerId, created);
      return yield* rooms.getByCode(created.code);
    });

    // Finishing the night switches nothing: the last game stays on the table, and stepping back
    // from the finished night reopens it.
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
      yield* ensureSeats(game.gameId, yield* gateway.lineup(room.code));
      const pack = yield* packs.get(ownerId, game.packId);
      const night = yield* nightOf(ownerId, plan);
      const round = roundSettings(night, plan.index, game);
      const planned = yield* rooms.update(room.code, { plan });
      const started = yield* startGame(planned, {
        gameId: game.gameId,
        pack,
        ...(round === undefined ? {} : { round }),
        nightIndex: plan.index,
        move: { leaving: before.index, entering: plan.index },
      });
      return started.room;
    });

    // A room that follows a saved night's plan (made before queues) keeps moving through it;
    // any other room starts the next game of its queue.
    const next = Effect.fn("RoomPlanService.next")(function* (ownerId: string, room: Room) {
      if (room.plan !== undefined && room.plan._tag !== "NoPlan") {
        return yield* move(ownerId, room, ADVANCE);
      }
      yield* startNext(ownerId, room);
      return yield* rooms.getByCode(room.code);
    });
    const previous = (ownerId: string, room: Room) => move(ownerId, room, BACK);

    const startSession = Effect.fn("RoomPlanService.startSession")(function* (
      ownerId: string,
      room: Room,
      request: SessionRequest,
    ) {
      const pack = yield* packFor(ownerId, request.gameId, request.packId);
      yield* ensureSeats(request.gameId, yield* gateway.lineup(room.code));
      const round = request.round;
      const started = yield* startGame(room, {
        gameId: request.gameId,
        ...(pack === undefined ? {} : { pack }),
        ...(round === undefined ? {} : { round }),
      });
      return started.session;
    });

    // The table waits in the lobby of the game it ended, with no pack, for the next one.
    const endSession = Effect.fn("RoomPlanService.endSession")(function* (
      _ownerId: string,
      room: Room,
    ) {
      const ended = yield* sessions.end(room);
      const settings = settingsWith(room, undefined);
      yield* rooms.update(room.code, { settings });
      yield* gateway.endSession(room.code, { opening: { mode: room.mode, settings } });
      return ended;
    });

    // A pack of the game on the table waits in its lobby. Any other pack, or one loaded after
    // the game ended, starts the next game with it, once the table is between games.
    const loadPack = Effect.fn("RoomPlanService.loadPack")(function* (
      ownerId: string,
      room: Room,
      packId: string,
      round?: RoundSettingsBody,
    ) {
      const pack = yield* packs.get(ownerId, packId);
      const lineup = yield* gateway.lineup(room.code);
      const session = yield* sessions.current(room);
      const sameGame = pack.gameId === room.mode;
      if (sameGame && lineup.phase !== "Finished" && !isSessionOver(session)) {
        yield* loadInto(room, pack, round);
        return;
      }
      yield* ensureBetweenGames(lineup);
      yield* ensureSeats(pack.gameId, lineup);
      yield* startGame(room, {
        gameId: pack.gameId,
        pack,
        ...(round === undefined ? {} : { round }),
      });
    });

    const removeQueued = Effect.fn("RoomPlanService.removeQueued")(function* (
      _ownerId: string,
      room: Room,
      id: string,
    ) {
      yield* queue.remove(room, id);
    });

    const reorderQueue = Effect.fn("RoomPlanService.reorderQueue")(function* (
      _ownerId: string,
      room: Room,
      ids: ReadonlyArray<string>,
    ) {
      return yield* queue.reorder(room, ids);
    });

    return RoomPlanService.of({
      start,
      next,
      previous,
      loadPack,
      startSession,
      endSession,
      queueGame,
      removeQueued,
      reorderQueue,
      startNext,
    });
  }),
);
