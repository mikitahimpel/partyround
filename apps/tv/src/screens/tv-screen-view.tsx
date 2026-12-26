import { TvScreen } from "../display/tv-screen.ts";
import { PairingScreen } from "./pairing-screen.tsx";
import { RoomScreen } from "./room-screen.tsx";
import { StatusScreen } from "./status-screens.tsx";

export const renderScreen = TvScreen.$match({
  Starting: () => <StatusScreen title="PartyRound" detail="Getting a pairing code…" busy />,
  Pairing: (pairing) => <PairingScreen {...pairing} />,
  CodeExpired: () => <StatusScreen title="That code expired" detail="Getting a fresh one…" busy />,
  Revoked: () => (
    <StatusScreen
      title="This TV was disconnected"
      detail="The host removed it from the room. A new pairing code is on its way."
    />
  ),
  LoadingRoom: () => <StatusScreen title="Paired" detail="Opening the room…" busy />,
  RoomMissing: () => (
    <StatusScreen
      title="That room is gone"
      detail="Ask the host to pair this TV with a room that is still open."
    />
  ),
  InRoom: (inRoom) => <RoomScreen {...inRoom} />,
});
