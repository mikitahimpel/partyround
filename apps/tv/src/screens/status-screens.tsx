import { useAtomSet } from "@effect/atom-react";
import { StyleSheet, View } from "react-native";

import { requestPairingCodeAtom } from "../state/display-atoms.ts";
import { tvSpace } from "../theme/index.ts";
import { FocusButton } from "../ui/focus-button.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { TvText } from "../ui/tv-text.tsx";

function StatusLayout({ title, detail }: { readonly title: string; readonly detail: string }) {
  return (
    <View style={styles.copy}>
      <TvText role="display">{title}</TvText>
      <TvText role="title-2" tone="muted">
        {detail}
      </TvText>
    </View>
  );
}

export function AwaitingCodeScreen() {
  return (
    <ScreenFrame>
      <View style={styles.center}>
        <StatusLayout title="PartyRound" detail="Getting a pairing code…" />
      </View>
    </ScreenFrame>
  );
}

export function PairingExpiredScreen() {
  const requestCode = useAtomSet(requestPairingCodeAtom);
  return (
    <ScreenFrame>
      <View style={styles.center}>
        <StatusLayout title="That code expired" detail="Codes last a few minutes. Get a new one." />
        <FocusButton label="Get a new code" onPress={() => requestCode()} preferredFocus />
      </View>
    </ScreenFrame>
  );
}

export function DisconnectedScreen() {
  return (
    <ScreenFrame>
      <View style={styles.center}>
        <StatusLayout title="Lost the room" detail="Reconnecting when the network is back…" />
      </View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", gap: tvSpace(12) },
  copy: { gap: tvSpace(4) },
});
