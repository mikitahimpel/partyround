import { TvScreen } from "@partyround/client-display";

import { tvLooks } from "../state/display-atoms.ts";
import { PairingScreen } from "./pairing-screen.tsx";
import { RoomScreen } from "../room/room-screen.tsx";
import { StatusScreen } from "./status-screens.tsx";

export const renderScreen = TvScreen.$match({
  Starting: () => <StatusScreen look={tvLooks.starting} />,
  Pairing: (pairing) => <PairingScreen {...pairing} />,
  CodeExpired: () => <StatusScreen look={tvLooks.codeExpired} />,
  Revoked: () => <StatusScreen look={tvLooks.revoked} />,
  LoadingRoom: () => <StatusScreen look={tvLooks.loadingRoom} />,
  RoomMissing: () => <StatusScreen look={tvLooks.roomMissing} />,
  InRoom: (inRoom) => <RoomScreen {...inRoom} />,
});
