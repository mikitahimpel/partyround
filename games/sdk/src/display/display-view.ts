import { Schema } from "effect";
import type { RoomState } from "../room/room-state";
import {
  type DisplayProjection,
  makeRoomViewSchema,
  projectRoomForDisplay,
} from "../room/room-view";

export const makeDisplayViewSchema = <S extends Schema.Top>(game: S) =>
  Schema.Struct({
    room: makeRoomViewSchema(game),
    timerEndsAt: Schema.NullOr(Schema.Number),
  });

export interface DisplayView<View> {
  readonly room: RoomState<View>;
  readonly timerEndsAt: number | null;
}

export const projectDisplayView = <Game, View>(
  definition: DisplayProjection<Game, View>,
  state: RoomState<Game>,
  timerEndsAt: number | undefined,
): DisplayView<View> => ({
  room: projectRoomForDisplay(definition, state),
  timerEndsAt: timerEndsAt ?? null,
});
