import { Data, Schema } from "effect";
import { PlayerId } from "../seat";

export const makeRoomEventSchema = <S extends Schema.Top>(event: S) =>
  Schema.TaggedUnion({
    PlayerJoined: { playerId: PlayerId, name: Schema.String },
    PlayerLeft: { playerId: PlayerId },
    PlayerReady: { playerId: PlayerId },
    PlayerUnready: { playerId: PlayerId },
    CountdownStarted: { startsAt: Schema.Number },
    CountdownCancelled: {},
    GameStarted: {},
    GameFinished: {},
    GameResumed: {},
    Game: { event },
  });

export type RoomEvent<Event> = Data.TaggedEnum<{
  PlayerJoined: { readonly playerId: string; readonly name: string };
  PlayerLeft: { readonly playerId: string };
  PlayerReady: { readonly playerId: string };
  PlayerUnready: { readonly playerId: string };
  CountdownStarted: { readonly startsAt: number };
  CountdownCancelled: {};
  GameStarted: {};
  GameFinished: {};
  GameResumed: {};
  Game: { readonly event: Event };
}>;

interface RoomEventDefinition extends Data.TaggedEnum.WithGenerics<1> {
  readonly taggedEnum: RoomEvent<this["A"]>;
}

export const RoomEvent = Data.taggedEnum<RoomEventDefinition>();
