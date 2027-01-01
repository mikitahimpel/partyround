import { Effect } from "effect";
import { Board } from "@partyround/game-board";
import { Quiz } from "@partyround/game-quiz";
import type { AnyGameDefinition, RoomState } from "@partyround/game-sdk";
import { WhoAmI } from "@partyround/game-who-am-i";
import type { CreatePackPayload } from "@partyround/protocol-library";
import type { GameModeId } from "@partyround/schema";
import {
  apiAs,
  createPack,
  joinAsGuest,
  keyFor,
  loadPack,
  openRoom,
  pairDisplay,
  PlaytestTarget,
  type Account,
} from "../front-desk";
import { check, during } from "../playtest-failed";
import { sit, type Seat } from "../seat";
import { listen, type Frame } from "../wire-screen";
import { BOARD_PACK } from "./board";
import { QUIZ_PACK } from "./quiz";

const ROLES_PACK: CreatePackPayload = {
  title: "Playtest roles",
  language: "en",
  gameId: "who-am-i",
  content: { roles: [{ name: "Batman" }, { name: "Robin" }, { name: "Alfred" }] },
};

const SECOND_QUIZ: CreatePackPayload = { ...QUIZ_PACK, title: "Playtest quiz, again" };

interface Stage {
  readonly game: AnyGameDefinition;
  readonly gameId: GameModeId;
  readonly pack: CreatePackPayload;
}

const STAGES: ReadonlyArray<Stage> = [
  { game: Quiz, gameId: "quiz", pack: QUIZ_PACK },
  { game: WhoAmI, gameId: "who-am-i", pack: ROLES_PACK },
  { game: Board, gameId: "board", pack: BOARD_PACK },
  { game: Quiz, gameId: "quiz", pack: SECOND_QUIZ },
];

type RoomFrame = {
  readonly room: {
    readonly members: ReadonlyArray<{ readonly name: string }>;
    readonly game?: { readonly gameId: string; readonly phase: string };
    readonly revision?: number;
  };
};

const roomOf = (frame: Frame) => (frame as unknown as RoomFrame).room;

const isRoomAt = (gameId: string, phase: string) => (frame: Frame) =>
  frame._tag === "Room" &&
  roomOf(frame).game?.gameId === gameId &&
  roomOf(frame).game?.phase === phase;

const seatedOnline = (count: number) => (room: RoomState<unknown>) =>
  room._tag === "Lobby" &&
  room.seats.length === count &&
  room.seats.every((seat) => seat.presence === "online");

const wsUrl = (apiUrl: string, path: string) =>
  `${apiUrl.replace(/\/+$/, "").replace(/^http(s?):/i, "ws$1:")}${path}`;

// Everyone takes their seat at this game, presses Ready, and the host starts and ends it.
const playStage = (stage: Stage, roomCode: string, people: ReadonlyArray<Account>) =>
  Effect.gen(function* () {
    const seats: Array<Seat<AnyGameDefinition>> = [];
    for (const person of people) {
      seats.push(yield* sit(stage.game, person.name, keyFor(roomCode, stage.gameId, person)));
    }
    for (const seat of seats) yield* seat.until("the table seated", seatedOnline(people.length));
    for (const seat of seats) yield* seat.command({ _tag: "Ready" });
    const [host] = seats;
    yield* host!.command({ _tag: "Start" });
    for (const seat of seats) yield* seat.until("the game", (room) => room._tag === "Playing");
    yield* host!.command({ _tag: "End" });
    for (const seat of seats) yield* seat.until("the end", (room) => room._tag === "Finished");
  }).pipe(Effect.scoped, during(`playing ${stage.gameId}`));

/**
 * One room plays every game in a row: quiz, who am I, board and quiz again with another pack.
 * The phones and two TVs stay in the room throughout: an old TV, paired and speaking protocol 1,
 * and a new one opened with the room's code at protocol 2. A guest arrives between games.
 */
export const playOneRoom = (host: Account) =>
  Effect.gen(function* () {
    const target = yield* PlaytestTarget;
    const api = yield* apiAs(host.token);
    const packs = yield* Effect.forEach(STAGES, (stage) => createPack(host, stage.pack));
    const room = yield* openRoom(host, {
      name: "Playtest one room",
      mode: "quiz",
      settings: { maxPlayers: 6 },
    });
    yield* loadPack(host, room.code, packs[0]!.id);
    const guests = yield* Effect.forEach(["Ari", "Bo"], (name) => joinAsGuest(room.code, name));
    const people: Array<Account> = [host, ...guests];

    const paired = yield* pairDisplay(host, room.code);
    const pairedQuery = `displayId=${paired.displayId}&token=${encodeURIComponent(paired.token)}`;
    const displayPath = `/ws/room/${room.code}/display`;
    const oldTv = yield* listen(
      "the old TV",
      wsUrl(target.apiUrl, `${displayPath}?${pairedQuery}`),
    );
    const newTv = yield* listen("the new TV", wsUrl(target.apiUrl, `${displayPath}?v=2`));

    for (const [index, stage] of STAGES.entries()) {
      const mark = yield* newTv.heard;
      if (index > 0) {
        const payload = { gameId: stage.gameId, packId: packs[index]!.id };
        const session = yield* api.library.startSession({ params: { code: room.code }, payload });
        yield* check(session.gameId === stage.gameId, `the room started ${session.gameId}`);
        yield* oldTv.until(
          `the switch to ${stage.gameId}`,
          (frame) => frame._tag === "Switched" && frame.mode === stage.gameId,
        );
      }
      if (index === STAGES.length - 1) people.push(yield* joinAsGuest(room.code, "Cy"));
      yield* newTv.until(`${stage.gameId} on the table`, isRoomAt(stage.gameId, "Lobby"), mark);
      yield* playStage(stage, room.code, people);
      yield* newTv.until(`${stage.gameId} finished`, isRoomAt(stage.gameId, "Finished"), mark);
    }

    // A game queued from outside the room reaches its protocol 2 clients at once, so a
    // connected phone reloads the room's queue without the page.
    const beforeQueue = yield* newTv.heard;
    yield* api.library.queueGame({
      params: { code: room.code },
      payload: { gameId: "board", packId: packs[2]!.id },
    });
    yield* newTv.until(
      "the queue's change",
      (frame) => frame._tag === "Room" && roomOf(frame).revision !== undefined,
      beforeQueue,
    );

    const mark = yield* newTv.heard;
    const ended = yield* api.library.endSession({ params: { code: room.code } });
    yield* check(ended.endedAt !== undefined, "the last game did not end");
    const between = yield* newTv.until("the room between games", isRoomAt("quiz", "Lobby"), mark);
    const members = roomOf(between).members.map((member) => member.name);
    yield* check(members.length === people.length, `the room knows ${members.join(", ")}`);

    const old = yield* oldTv.frames;
    const tags = new Set(old.map((frame) => frame._tag));
    yield* check(!tags.has("Room"), "the old TV was sent the room's own message");
    yield* check(
      [...tags].every((tag) => tag === "Snapshot" || tag === "Switched"),
      `the old TV heard ${[...tags].join(", ")}`,
    );
    const switches = old.filter((frame) => frame._tag === "Switched").map((frame) => frame.mode);
    yield* check(
      JSON.stringify(switches) === JSON.stringify(["who-am-i", "board", "quiz"]),
      `the old TV switched to ${switches.join(", ")}`,
    );
    const history = yield* api.rooms.get({ params: { code: room.code } });
    yield* check(history.mode === "quiz", `the room reads as ${history.mode}`);
    // Each quiz finished with everyone's scores, kept in the room's sessions.
    const played = yield* api.rooms.sessions({ params: { code: room.code } });
    const scoredQuizzes = played.filter((session) => session.gameId === "quiz" && session.scores);
    yield* check(
      played.length === STAGES.length && scoredQuizzes.length === 2,
      `the room kept ${played.length} games, ${scoredQuizzes.length} quizzes with scores`,
    );
    yield* check(
      (history.gamesPlayed ?? 0) >= scoredQuizzes.length,
      `the room counts ${history.gamesPlayed} games played`,
    );
    return { roomCode: room.code };
  }).pipe(during("playing every game in one room"));
