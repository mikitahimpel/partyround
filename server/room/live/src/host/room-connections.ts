import { Context, Data, type Effect } from "effect";

export type Viewer = Data.TaggedEnum<{
  Player: { readonly playerId: string };
  Display: { readonly displayId: string };
}>;
export const Viewer = Data.taggedEnum<Viewer>();

export interface RoomConnection {
  readonly viewer: Viewer;
  readonly connectionId: string;
  // The protocol the client asked for: 2 hears the room's own message beside the game's.
  readonly version: number;
  readonly send: (message: string) => void;
}

export class RoomConnections extends Context.Service<
  RoomConnections,
  { readonly list: () => ReadonlyArray<RoomConnection> }
>()("RoomConnections") {}

/** A finished game's scores, each with the name its player played under. */
export interface FinalScore {
  readonly playerId: string;
  readonly name: string;
  readonly points: number;
}

/**
 * Where the room keeps a finished game's scores beyond itself (D1's session), so lists and the
 * evening's summary read them without waking the room. Keeping them may fail; the game goes on.
 */
export class RoomResults extends Context.Service<
  RoomResults,
  { readonly record: (scores: ReadonlyArray<FinalScore>) => Effect.Effect<void> }
>()("RoomResults") {}

export class RoomAlarm extends Context.Service<
  RoomAlarm,
  { readonly scheduleAt: (at: number) => void }
>()("RoomAlarm") {}

const isPlayer = (viewer: Viewer, playerId: string) =>
  viewer._tag === "Player" && viewer.playerId === playerId;

export const shouldMarkPlayerDisconnected = (options: {
  readonly playerId: string;
  readonly closingConnectionId: string | undefined;
  readonly openConnections: ReadonlyArray<Pick<RoomConnection, "viewer" | "connectionId">>;
}) =>
  !options.openConnections.some(
    (connection) =>
      isPlayer(connection.viewer, options.playerId) &&
      connection.connectionId !== options.closingConnectionId,
  );
