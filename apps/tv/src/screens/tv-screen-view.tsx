import { TvScreen } from "../display/tv-screen.ts";
import { PairingScreen } from "./pairing-screen.tsx";
import { RoomScreen } from "../room/room-screen.tsx";
import {
  codeExpiredLook,
  loadingRoomLook,
  revokedLook,
  roomMissingLook,
  startingLook,
} from "./status-looks.ts";
import { StatusScreen } from "./status-screens.tsx";

export const renderScreen = TvScreen.$match({
  Starting: () => <StatusScreen look={startingLook} />,
  Pairing: (pairing) => <PairingScreen {...pairing} />,
  CodeExpired: () => <StatusScreen look={codeExpiredLook} />,
  Revoked: () => <StatusScreen look={revokedLook} />,
  LoadingRoom: () => <StatusScreen look={loadingRoomLook} />,
  RoomMissing: () => <StatusScreen look={roomMissingLook} />,
  InRoom: (inRoom) => <RoomScreen {...inRoom} />,
});
