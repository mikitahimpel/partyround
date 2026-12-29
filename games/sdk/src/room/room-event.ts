import { Schema } from "effect";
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

export type RoomEvent<Event> =
  | { readonly _tag: "PlayerJoined"; readonly playerId: string; readonly name: string }
  | { readonly _tag: "PlayerLeft"; readonly playerId: string }
  | { readonly _tag: "PlayerReady"; readonly playerId: string }
  | { readonly _tag: "PlayerUnready"; readonly playerId: string }
  | { readonly _tag: "CountdownStarted"; readonly startsAt: number }
  | { readonly _tag: "CountdownCancelled" }
  | { readonly _tag: "GameStarted" }
  | { readonly _tag: "GameFinished" }
  | { readonly _tag: "GameResumed" }
  | { readonly _tag: "Game"; readonly event: Event };
