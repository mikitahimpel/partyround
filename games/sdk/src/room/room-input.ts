import { Data, Schema } from "effect";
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

export type RoomInput<Action> = Data.TaggedEnum<{
  Join: { readonly playerId: string; readonly name: string; readonly role: SeatRole };
  Leave: { readonly playerId: string };
  Ready: { readonly playerId: string };
  Unready: { readonly playerId: string };
  Start: { readonly playerId: string };
  End: { readonly playerId: string };
  Resume: { readonly playerId: string };
  Countdown: {};
  Play: { readonly actor: Actor; readonly action: Action };
}>;

interface RoomInputDefinition extends Data.TaggedEnum.WithGenerics<1> {
  readonly taggedEnum: RoomInput<this["A"]>;
}

export const RoomInput = Data.taggedEnum<RoomInputDefinition>();
