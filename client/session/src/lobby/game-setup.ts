import { Option, Schema } from "effect";
import {
  currentGame,
  GameModeId,
  planProgress,
  type Room,
  type RoomPack,
  type RoomPlan,
} from "@partyround/schema";

/**
 * The one line the lobby gives the game ahead: the pack a game night chose, the pack the host
 * loaded, or none yet. `count` and `unit` are the pack's size in the game's own words.
 */
export const GameSetup = Schema.TaggedUnion({
  NightGame: {
    gameId: GameModeId,
    packTitle: Schema.String,
    nightTitle: Schema.String,
    position: Schema.Number,
    total: Schema.Number,
  },
  Pack: {
    gameId: GameModeId,
    title: Schema.String,
    count: Schema.Number,
    unit: Schema.String,
  },
  NoPack: { gameId: GameModeId },
});
export type GameSetup = typeof GameSetup.Type;

const { NightGame, Pack, NoPack } = GameSetup.cases;

// A night of one game is just that game: its lobby names the pack, not "game 1 of 1".
const isNightOfSeveral = (plan: RoomPlan) =>
  Option.exists(planProgress(plan), (progress) => progress.total > 1);

const nightGameOf = (room: Room): Option.Option<GameSetup> => {
  const plan = room.plan;
  if (plan === undefined || !isNightOfSeveral(plan)) return Option.none();
  return Option.zipWith(currentGame(plan), planProgress(plan), (game, progress) =>
    NightGame.make({
      gameId: game.gameId,
      packTitle: game.packTitle,
      nightTitle: progress.title,
      position: progress.position,
      total: progress.total,
    }),
  );
};

// Loading a pack, or switching to a night's next game, records it on the room; a pack loaded
// while the player is connected arrives from the room as it happens and is the newer one.
const loadedPackOf = (room: Room, pushed: Option.Option<RoomPack>): Option.Option<GameSetup> =>
  pushed.pipe(
    Option.orElse(() => Option.fromNullishOr(room.settings.pack)),
    Option.map((pack) =>
      Pack.make({ gameId: room.mode, title: pack.title, count: pack.count, unit: pack.unit }),
    ),
  );

export const gameSetupOf = (
  room: Room,
  pushed: Option.Option<RoomPack> = Option.none(),
): GameSetup =>
  nightGameOf(room).pipe(
    Option.orElse(() => loadedPackOf(room, pushed)),
    Option.getOrElse(() => NoPack.make({ gameId: room.mode })),
  );
