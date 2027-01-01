import { Option } from "effect";
import type { PlayerScore, RoomLobbyView } from "@partyround/game-sdk";

// The last game's podium has three steps; the evening's score shows the leaders that fit beside
// the room code on a 720p screen.
const PODIUM_PLACES = 3;
const EVENING_ROWS = 5;

export interface EveningScore {
  readonly playerId: string;
  readonly name: string;
  readonly points: number;
}

/** The room between its games: how the last one ended and who leads the evening. */
export interface Evening {
  readonly gamesFinished: number;
  readonly online: number;
  /** The game the last result scores, for its name. */
  readonly lastGameId: string;
  readonly lastPodium: ReadonlyArray<EveningScore>;
  readonly leaders: ReadonlyArray<EveningScore>;
}

const byPoints = (left: PlayerScore, right: PlayerScore) => right.points - left.points;

const named = (room: RoomLobbyView) => {
  const names = new Map(room.members.map((member) => [member.playerId, member.name]));
  return (score: PlayerScore): EveningScore => ({
    playerId: score.playerId,
    name: names.get(score.playerId) ?? "",
    points: score.points,
  });
};

/** The evening so far, once the room has finished a game; none before its first result. */
export const eveningOf = (lobby: Option.Option<RoomLobbyView>): Evening | undefined => {
  const room = Option.getOrUndefined(lobby);
  if (room === undefined || room.gamesFinished === 0 || room.lastResult === undefined) {
    return undefined;
  }
  const toNamed = named(room);
  const lastScores = [...room.lastResult.scores].sort(byPoints);
  return {
    gamesFinished: room.gamesFinished,
    online: room.members.filter((member) => member.presence === "online").length,
    lastGameId: room.lastResult.gameId,
    lastPodium: lastScores.slice(0, PODIUM_PLACES).map(toNamed),
    leaders: room.totals.slice(0, EVENING_ROWS).map(toNamed),
  };
};
