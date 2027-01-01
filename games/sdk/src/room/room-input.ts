import { Data, Schema } from "effect";
import { Actor, PlayerId, SeatRole } from "../seat";
import { ReviewIndex } from "./room-state";

export const makeRoomInputSchema = <S extends Schema.Top>(action: S) =>
  Schema.TaggedUnion({
    Join: { playerId: PlayerId, name: Schema.String, role: SeatRole },
    Leave: { playerId: PlayerId },
    Ready: { playerId: PlayerId },
    Unready: { playerId: PlayerId },
    Start: { playerId: PlayerId },
    End: { playerId: PlayerId },
    Resume: { playerId: PlayerId },
    Review: { playerId: PlayerId, index: Schema.NullOr(ReviewIndex) },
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
  /** The host shows a played question on the big screens, or goes back to the results (null). */
  Review: { readonly playerId: string; readonly index: number | null };
  Countdown: {};
  Play: { readonly actor: Actor; readonly action: Action };
}>;

interface RoomInputDefinition extends Data.TaggedEnum.WithGenerics<1> {
  readonly taggedEnum: RoomInput<this["A"]>;
}

export const RoomInput = Data.taggedEnum<RoomInputDefinition>();
