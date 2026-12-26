import { Context } from "effect";

export interface RoomConnection {
  readonly playerId: string;
  readonly connectionId: string;
  readonly send: (message: string) => void;
}

export class RoomConnections extends Context.Service<
  RoomConnections,
  { readonly list: () => ReadonlyArray<RoomConnection> }
>()("RoomConnections") {}

export class RoomAlarm extends Context.Service<
  RoomAlarm,
  { readonly scheduleAt: (at: number) => void }
>()("RoomAlarm") {}

export const shouldMarkPlayerDisconnected = (options: {
  readonly playerId: string;
  readonly closingConnectionId: string | undefined;
  readonly openConnections: ReadonlyArray<Pick<RoomConnection, "playerId" | "connectionId">>;
}) =>
  !options.openConnections.some(
    (connection) =>
      connection.playerId === options.playerId &&
      connection.connectionId !== options.closingConnectionId,
  );
