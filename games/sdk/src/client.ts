import type { AnyGameDefinition, GamePlayerView } from "./game-definition";
import type { RoomState } from "./room/room-state";
import type { PlayerId, Seat } from "./seat";

export interface ClientContext {
  readonly viewer: PlayerId;
  readonly seats: ReadonlyArray<Seat>;
}

export interface GameClient<G extends AnyGameDefinition, Model> {
  readonly game: G;
  readonly project: (view: GamePlayerView<G>, context: ClientContext) => Model;
}

export type ClientModel<C> = C extends GameClient<any, infer Model> ? Model : never;

export const defineClient = <G extends AnyGameDefinition, Model>(
  game: G,
  project: (view: GamePlayerView<G>, context: ClientContext) => Model,
): GameClient<G, Model> => ({ game, project });

export const projectRoomForClient = <G extends AnyGameDefinition, Model>(
  client: GameClient<G, Model>,
  room: RoomState<GamePlayerView<G>>,
  viewer: PlayerId,
): RoomState<Model> => {
  if (room._tag === "Lobby" || room._tag === "Starting") return room;
  return { ...room, game: client.project(room.game, { viewer, seats: room.seats }) };
};
