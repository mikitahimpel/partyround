import { useAtomValue } from "@effect/atom-react";

import { DisplayState } from "../display/display-state.ts";
import { displayStateAtom } from "../state/display-atoms.ts";
import { LobbyScreen } from "./lobby-screen.tsx";
import { PairingScreen } from "./pairing-screen.tsx";
import { PodiumScreen } from "./podium-screen.tsx";
import { RevealScreen } from "./reveal-screen.tsx";
import { RoundScreen } from "./round-screen.tsx";
import { ScoreboardScreen } from "./scoreboard-screen.tsx";
import { AwaitingCodeScreen, DisconnectedScreen, PairingExpiredScreen } from "./status-screens.tsx";

const renderState = DisplayState.match({
  AwaitingCode: () => <AwaitingCodeScreen />,
  Pairing: (pairing) => <PairingScreen {...pairing} />,
  PairingExpired: () => <PairingExpiredScreen />,
  Lobby: ({ session }) => <LobbyScreen session={session} />,
  Playing: (playing) => <RoundScreen {...playing} />,
  Reveal: (reveal) => <RevealScreen {...reveal} />,
  Scoreboard: (scoreboard) => <ScoreboardScreen {...scoreboard} />,
  Podium: ({ session, standings }) => <PodiumScreen session={session} standings={standings} />,
  Disconnected: () => <DisconnectedScreen />,
});

export function DisplayScreen() {
  return renderState(useAtomValue(displayStateAtom));
}
