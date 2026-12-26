import { useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { StyleSheet, View } from "react-native";

import { nowAtom } from "../state/display-atoms.ts";
import { TV_HERO_FONT_SIZE, tvSpace } from "../theme/index.ts";
import { QrCode } from "../ui/qr-code.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { TvText } from "../ui/tv-text.tsx";

const QR_SIZE = 420;
const SECONDS_PER_MINUTE = 60;
const MILLIS_PER_SECOND = 1000;
// Wide tracking keeps similar glyphs (8/B, 0/O) apart when read from the sofa.
const CODE_TRACKING = 24;

type PairingScreenProps = {
  readonly code: string;
  readonly pairUrl: string;
  readonly expiresAt: number;
};

function expiryLabel(expiresAt: number, nowMs: number): string {
  const seconds = Math.max(Math.ceil((expiresAt - nowMs) / MILLIS_PER_SECOND), 0);
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  const rest = String(seconds % SECONDS_PER_MINUTE).padStart(2, "0");
  return `Code expires in ${minutes}:${rest}`;
}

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
          <TvText role="title-2">On your phone, open the room and choose “Add a TV”.</TvText>
          <TvText role="title-3" tone="subtle">
            {expiryLabel(expiresAt, now)}
          </TvText>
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
