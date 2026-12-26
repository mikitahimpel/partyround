import { useAtomValue } from "@effect/atom-react";
import {
  clockLabel,
  QrCode,
  secondsUntil,
  TV_HERO_FONT_SIZE,
  tvSpace,
  TvText,
} from "@partyround/tv-ui";
import { AsyncResult } from "effect/reactivity";
import { StyleSheet, View } from "react-native";

import { nowAtom } from "../state/display-atoms.ts";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { TryDemoButton } from "../ui/demo-controls.tsx";

const QR_SIZE = 420;
// Wide tracking keeps similar glyphs (8/B, 0/O) apart when read from the sofa.
const CODE_TRACKING = 24;

type PairingScreenProps = {
  readonly code: string;
  readonly pairUrl: string;
  readonly expiresAt: number;
};

export function PairingScreen({ code, pairUrl, expiresAt }: PairingScreenProps) {
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => Date.now());
  return (
    <ScreenFrame>
      <View style={styles.layout}>
        <View style={styles.copy}>
          <TvText role="title-1" tone="muted">
            Pair this TV
          </TvText>
          <TvText role="display" style={styles.code}>
            {code}
          </TvText>
          <TvText role="title-2">
            Scan the code, or open your room on PartyRound and choose TV.
          </TvText>
          <TvText role="title-3" tone="subtle">
            Code expires in {clockLabel(secondsUntil(expiresAt, now))}
          </TvText>
          <TryDemoButton />
        </View>
        <QrCode value={pairUrl} size={QR_SIZE} />
      </View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1, flexDirection: "row", alignItems: "center", gap: tvSpace(24) },
  copy: { flex: 1, gap: tvSpace(6) },
  code: {
    fontSize: TV_HERO_FONT_SIZE,
    lineHeight: TV_HERO_FONT_SIZE,
    letterSpacing: CODE_TRACKING,
    fontVariant: ["tabular-nums"],
  },
});
