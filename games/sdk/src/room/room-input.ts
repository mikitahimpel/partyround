import { Schema } from "effect";
import { Actor, PlayerId, SeatRole } from "../seat";

export const makeRoomInputSchema = <S extends Schema.Top>(action: S) =>
  Schema.TaggedUnion({
    Join: { playerId: PlayerId, name: Schema.String, role: SeatRole },
    Leave: { playerId: PlayerId },
    Ready: { playerId: PlayerId },
    Unready: { playerId: PlayerId },
    Start: { playerId: PlayerId },
    End: { playerId: PlayerId },
    Resume: { playerId: PlayerId },
    Countdown: {},
    Play: { actor: Actor, action },
  });

export type RoomInput<Action> =
  | {
      readonly _tag: "Join";
      readonly playerId: string;
      readonly name: string;
      readonly role: SeatRole;
    }
  | { readonly _tag: "Leave"; readonly playerId: string }
  | { readonly _tag: "Ready"; readonly playerId: string }
  | { readonly _tag: "Unready"; readonly playerId: string }
  | { readonly _tag: "Start"; readonly playerId: string }
  | { readonly _tag: "End"; readonly playerId: string }
  | { readonly _tag: "Resume"; readonly playerId: string }
  | { readonly _tag: "Countdown" }
  | { readonly _tag: "Play"; readonly actor: Actor; readonly action: Action };
