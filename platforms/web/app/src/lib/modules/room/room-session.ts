import { Option } from "effect";
import { RoomKey, type ConnectionState, type Credentials } from "@partyround/client-session";
import type { Room } from "@partyround/schema";

export type RoomSignal = "live" | "syncing" | "reconnecting" | "offline";

// Guests who opened a link without joining still watch the room under a placeholder id.
const ANONYMOUS_PLAYER = "anonymous";

export const roomKeyOf = (room: Room, credentials: Option.Option<Credentials>) =>
  new RoomKey({
    roomCode: room.code,
    mode: room.mode,
    playerId: Option.match(credentials, {
      onNone: () => ANONYMOUS_PLAYER,
      onSome: (creds) => creds.userId,
    }),
    token: Option.match(credentials, { onNone: () => null, onSome: (creds) => creds.token }),
  });

export const signalOf = (connection: ConnectionState): RoomSignal => {
  switch (connection._tag) {
    case "Open":
      return "live";
    case "Idle":
    case "Connecting":
      return "syncing";
    case "Reconnecting":
      return "reconnecting";
    case "Closed":
      return "offline";
  }
};
