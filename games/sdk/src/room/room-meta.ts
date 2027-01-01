import { Schema } from "effect";
import { findSeat, PlayerId, Presence, SeatRole, type Seat } from "../seat";
import type { RoomPhase } from "./room-state";
import { rankTopics, TopicSuggestion, type RoomTopics } from "./room-topics";

/**
 * Someone who came to the room. They stay a member across every game it plays, online or not;
 * their role is the room's (its owner hosts), not a game's.
 */
export const RoomMember = Schema.Struct({
  playerId: PlayerId,
  name: Schema.String,
  role: SeatRole,
  presence: Presence,
  team: Schema.optional(Schema.String),
});
export type RoomMember = typeof RoomMember.Type;

export const RoomTeam = Schema.Struct({ id: Schema.String, name: Schema.String });
export type RoomTeam = typeof RoomTeam.Type;

export const PlayerScore = Schema.Struct({ playerId: PlayerId, points: Schema.Number });
export type PlayerScore = typeof PlayerScore.Type;

/** How one game of the room ended: each player's points in it. */
export const GameResult = Schema.Struct({
  gameId: Schema.String,
  scores: Schema.Array(PlayerScore),
});
export type GameResult = typeof GameResult.Type;

export const RoomGamePhase = Schema.Literals(["Lobby", "Starting", "Playing", "Finished"]);

/** The game on the table and what it is doing. */
export const RoomGame = Schema.Struct({ gameId: Schema.String, phase: RoomGamePhase });
export type RoomGame = typeof RoomGame.Type;

// A result is kept under the game it scores, so a game finished twice (resumed by the host, or
// returned to in a game night) replaces its result instead of counting again.
const KeptResult = Schema.Struct({ key: Schema.String, result: GameResult });
type KeptResult = typeof KeptResult.Type;

/** What the room keeps across its games, beside the game on the table. */
export const RoomMeta = Schema.Struct({
  members: Schema.Array(RoomMember),
  teams: Schema.Array(RoomTeam),
  results: Schema.Array(KeptResult),
  // How many games the room has started; numbers the key of each game's result.
  gamesStarted: Schema.Int,
  game: Schema.optional(RoomGame),
  // The key the game on the table keeps its result under.
  resultKey: Schema.optional(Schema.String),
  // Counts the changes made outside the room's socket (its queue): a client that sees it move
  // reloads the room.
  revision: Schema.optional(Schema.Int),
  // Players suggest topics for the next quiz once the host opens them; both are kept for rooms
  // saved before topics existed as optional.
  topicsOpen: Schema.optional(Schema.Boolean),
  topics: Schema.optional(Schema.Array(TopicSuggestion)),
});
export type RoomMeta = typeof RoomMeta.Type;

export const emptyRoomMeta: RoomMeta = { members: [], teams: [], results: [], gamesStarted: 0 };

/** The room as its clients see it, between games and during them. */
export const RoomLobbyView = Schema.Struct({
  members: Schema.Array(RoomMember),
  teams: Schema.Array(RoomTeam),
  // Every player's points over every game the room finished, highest first.
  totals: Schema.Array(PlayerScore),
  lastResult: Schema.optional(GameResult),
  gamesFinished: Schema.Int,
  game: Schema.optional(RoomGame),
  revision: Schema.optional(Schema.Int),
  // Whether players may suggest topics, and theirs, the most liked first.
  topicsOpen: Schema.optional(Schema.Boolean),
  topics: Schema.optional(Schema.Array(TopicSuggestion)),
});
export type RoomLobbyView = typeof RoomLobbyView.Type;

/**
 * The room's own message, beside the game's: sent only to clients that asked for protocol 2,
 * to players and displays alike. Clients of protocol 1 never see it.
 */
export const RoomMessage = Schema.TaggedStruct("Room", { room: RoomLobbyView });
export type RoomMessage = typeof RoomMessage.Type;

export const ROOM_PROTOCOL_VERSION = 2;

const memberOfSeat = (seat: Seat, known: RoomMember | undefined): RoomMember => ({
  ...known,
  playerId: seat.playerId,
  name: seat.name,
  role: seat.role,
  presence: seat.presence,
});

const offline = (member: RoomMember): RoomMember => ({ ...member, presence: "offline" });

/**
 * The members after the table changed: everyone seated is a member with their seat's name, role
 * and presence; a member who has no seat in this game is offline.
 */
export const seatMembers = (meta: RoomMeta, seats: ReadonlyArray<Seat>): RoomMeta => {
  const known = new Map(meta.members.map((member) => [member.playerId, member]));
  const kept = meta.members.map((member) => {
    const seat = findSeat(seats, member.playerId);
    return seat === undefined ? offline(member) : memberOfSeat(seat, member);
  });
  const newcomers = seats.filter((seat) => !known.has(seat.playerId));
  const joined = newcomers.map((seat) => memberOfSeat(seat, undefined));
  return { ...meta, members: [...kept, ...joined] };
};

/** Nobody is connected: every member is offline. */
export const everyoneAway = (meta: RoomMeta): RoomMeta => ({
  ...meta,
  members: meta.members.map(offline),
});

/**
 * The next game is on the table. A game night names the game by its place in the night, so a
 * game it returns to keeps one result; any other game gets a key of its own.
 */
export const enterGame = (
  meta: RoomMeta,
  game: RoomGame,
  nightIndex: number | undefined,
): RoomMeta => {
  const gamesStarted = meta.gamesStarted + 1;
  const resultKey = nightIndex === undefined ? `game:${gamesStarted}` : `night:${nightIndex}`;
  return { ...meta, game, gamesStarted, resultKey };
};

const keyOf = (meta: RoomMeta) => meta.resultKey ?? `game:${meta.gamesStarted}`;

const keepResult = (results: ReadonlyArray<KeptResult>, kept: KeptResult) => [
  ...results.filter((result) => result.key !== kept.key),
  kept,
];

/**
 * The game on the table moved to `phase`. When it has just finished, its scores are kept as its
 * result; `scores` is asked only then.
 */
export const followGame = (
  meta: RoomMeta,
  game: RoomGame,
  scores: () => ReadonlyArray<PlayerScore> | undefined,
): RoomMeta => {
  const justFinished = game.phase === "Finished" && meta.game?.phase !== "Finished";
  const followed = { ...meta, game };
  if (!justFinished) return followed;
  const finalScores = scores();
  if (finalScores === undefined) return followed;
  const kept = { key: keyOf(meta), result: { gameId: game.gameId, scores: finalScores } };
  return { ...followed, results: keepResult(meta.results, kept) };
};

const addScore = (totals: Map<string, number>, score: PlayerScore) =>
  totals.set(score.playerId, (totals.get(score.playerId) ?? 0) + score.points);

const totalsOf = (results: ReadonlyArray<KeptResult>): ReadonlyArray<PlayerScore> => {
  const totals = new Map<string, number>();
  for (const kept of results) for (const score of kept.result.scores) addScore(totals, score);
  const scores = [...totals].map(([playerId, points]) => ({ playerId, points }));
  return scores.sort((left, right) => right.points - left.points);
};

export const lobbyView = (meta: RoomMeta): RoomLobbyView => {
  const last = meta.results.at(-1);
  return {
    members: meta.members,
    teams: meta.teams,
    totals: totalsOf(meta.results),
    ...(last === undefined ? {} : { lastResult: last.result }),
    gamesFinished: meta.results.length,
    ...(meta.game === undefined ? {} : { game: meta.game }),
    ...(meta.revision === undefined ? {} : { revision: meta.revision }),
    topicsOpen: meta.topicsOpen ?? false,
    topics: rankTopics(meta.topics ?? []),
  };
};

/** The room changed outside its socket (its queue): clients hear a new revision. */
export const touchRoom = (meta: RoomMeta): RoomMeta => ({
  ...meta,
  revision: (meta.revision ?? 0) + 1,
});

export const topicsOf = (meta: RoomMeta): RoomTopics => ({
  open: meta.topicsOpen ?? false,
  topics: meta.topics ?? [],
});

export const withTopics = (meta: RoomMeta, topics: RoomTopics): RoomMeta => ({
  ...meta,
  topicsOpen: topics.open,
  topics: topics.topics,
});

export const roomGameOf = (gameId: string, phase: RoomPhase): RoomGame => ({ gameId, phase });
