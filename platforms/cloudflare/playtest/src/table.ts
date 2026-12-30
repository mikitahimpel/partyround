import { Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { Socket } from "effect/socket";
import { DisplaySocket, RoomSocket, SessionConfig } from "@partyround/client-session";
import type { AnyGameDefinition, GamePlayerView, RoomState } from "@partyround/game-sdk";
import type { Room } from "@partyround/schema";
import {
  joinAsGuest,
  keyFor,
  pairDisplay,
  PlaytestTarget,
  type Account,
  type Target,
} from "./front-desk";
import { check, during } from "./playtest-failed";
import { watch, type Screen } from "./screen";
import { sit, type Seat } from "./seat";

/** Sockets and HTTP as the browser has them, pointed at `target`. */
export const playtestLayer = (target: Target) =>
  Layer.mergeAll(RoomSocket.layer, DisplaySocket.layer).pipe(
    Layer.provide(Socket.layerWebSocketConstructorGlobal),
    Layer.provide(Layer.succeed(SessionConfig, { apiUrl: target.apiUrl })),
    Layer.merge(FetchHttpClient.layer),
    Layer.merge(Layer.succeed(PlaytestTarget, target)),
  );

/** Everyone around one room: the host's phone, each guest's phone and the TV. */
export interface Table<G extends AnyGameDefinition> {
  readonly room: Room;
  readonly host: Seat<G>;
  readonly guests: ReadonlyArray<Seat<G>>;
  readonly screen: Screen<G>;
}

/** The host and the guests in the order they sat down. */
export const everyone = <G extends AnyGameDefinition>(table: Table<G>) => [
  table.host,
  ...table.guests,
];

const seated = (count: number) => (room: RoomState<unknown>) =>
  room._tag === "Lobby" && room.seats.length === count;

/** The host opens the room on their phone and pairs the TV; the guests join by the code. */
export const gather = Effect.fn("Playtest.gather")(function* <G extends AnyGameDefinition>(
  game: G,
  host: Account,
  room: Room,
  guestNames: ReadonlyArray<string>,
) {
  const hostSeat = yield* sit(game, host.name, keyFor(room.code, room.mode, host));
  const screen = yield* watch(game, yield* pairDisplay(host, room.code));
  const guests = yield* Effect.forEach(guestNames, (name) =>
    joinAsGuest(room.code, name).pipe(
      Effect.flatMap((guest) => sit(game, name, keyFor(room.code, room.mode, guest))),
    ),
  );
  const table: Table<G> = { room, host: hostSeat, guests, screen };
  const count = guestNames.length + 1;
  for (const seat of everyone(table)) yield* seat.until("everyone in the lobby", seated(count));
  yield* screen.until("everyone in the lobby", (view) => seated(count)(view.room));
  const lobby = yield* hostSeat.room;
  const roles = lobby.seats.map((seat) => `${seat.name}:${seat.role}`);
  const expected = [`${host.name}:host`, ...guestNames.map((name) => `${name}:guest`)];
  yield* check(
    JSON.stringify(roles) === JSON.stringify(expected),
    `the lobby seats ${roles.join(", ")}, expected ${expected.join(", ")}`,
  );
  return table;
});

const isPlaying = (room: RoomState<unknown>) => room._tag === "Playing";

/** Everyone presses Ready, the host presses Start, and the countdown runs out on the alarm. */
export const startGame = <G extends AnyGameDefinition>(table: Table<G>) =>
  Effect.gen(function* () {
    for (const seat of everyone(table)) yield* seat.command({ _tag: "Ready" });
    yield* table.host.command({ _tag: "Start" });
    yield* table.screen.until("the countdown", (view) => view.room._tag !== "Lobby");
    for (const seat of everyone(table)) yield* seat.until("the game", isPlaying);
    yield* table.screen.until("the game", (view) => isPlaying(view.room));
  }).pipe(during("starting the game"));

/** The game this seat's room is playing, or a failure while it is not. */
export const gameOf = <G extends AnyGameDefinition>(room: RoomState<GamePlayerView<G>>) =>
  room._tag === "Playing" || room._tag === "Finished" ? room.game : undefined;

/** The host ends the game and every phone and the TV land on the final screen. */
export const finishGame = <G extends AnyGameDefinition>(table: Table<G>) =>
  Effect.gen(function* () {
    yield* table.host.command({ _tag: "End" });
    for (const seat of everyone(table)) {
      yield* seat.until("the final screen", (room) => room._tag === "Finished");
    }
    yield* table.screen.until("the final screen", (view) => view.room._tag === "Finished");
  }).pipe(during("ending the game"));
