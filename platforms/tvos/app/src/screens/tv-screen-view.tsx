import { type StatusLooks, TvScreen } from "@partyround/client-display";

import { useTvLocale } from "../i18n/use-tv-copy.ts";
import { tvLooksFor } from "../state/display-atoms.ts";
import { LinkedScreen } from "./linked-screen.tsx";
import { PairingScreen } from "./pairing-screen.tsx";
import { RoomScreen } from "../room/room-screen.tsx";
import { StatusScreen } from "./status-screens.tsx";

const renderWith = (looks: StatusLooks) =>
  TvScreen.$match({
    Starting: () => <StatusScreen look={looks.starting} />,
    Pairing: (pairing) => <PairingScreen {...pairing} />,
    Linked: (linked) => <LinkedScreen owner={linked.owner} rooms={linked.rooms} />,
    CodeExpired: () => <StatusScreen look={looks.codeExpired} />,
    Revoked: () => <StatusScreen look={looks.revoked} />,
    LoadingRoom: () => <StatusScreen look={looks.loadingRoom} />,
    RoomMissing: () => <StatusScreen look={looks.roomMissing} />,
    InRoom: (inRoom) => <RoomScreen {...inRoom} />,
  });

/** Draws what the TV shows, in the language set on the TV. */
export function TvScreenView({ screen }: { readonly screen: TvScreen }) {
  return renderWith(tvLooksFor(useTvLocale()))(screen);
}
