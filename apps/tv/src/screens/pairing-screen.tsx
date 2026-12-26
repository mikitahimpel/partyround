import { useAtomValue } from "@effect/atom-react";
import {
  clockLabel,
  Eyebrow,
  QrCode,
  secondsUntil,
  stageColors,
  stageEnter,
  StageText,
} from "@partyround/tv-ui";
import { AsyncResult } from "effect/reactivity";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { HeaderSide } from "../room/room-header-model.ts";
import { RoomHeader } from "../room/room-header.tsx";
import { nowAtom } from "../state/display-atoms.ts";
import { HeroCard } from "../ui/hero-card.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { hostOf } from "../ui/url-host.ts";

const QR_SIZE = 220;
// The code fills about half the tile's screen height, like a label on a real tile.
const CODE_FONT_SIZE = 150;
// Wide tracking keeps similar glyphs (8/B, 0/O) apart when read from the sofa.
const CODE_TRACKING = 8;

const header = {
  left: HeaderSide.Brand(),
  right: HeaderSide.Label({ label: "Apple TV", dot: "game" }),
};

type PairingScreenProps = {
  readonly code: string;
  readonly pairUrl: string;
  readonly expiresAt: number;
};

function PairingCode({ code }: { readonly code: string }) {
  return (
    <StageText role="hero" mono color={stageColors.ink} numberOfLines={1} style={styles.code}>
      {code}
    </StageText>
  );
}

export function PairingScreen({ code, pairUrl, expiresAt }: PairingScreenProps) {
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => Date.now());
  return (
    <ScreenFrame header={<RoomHeader header={header} />}>
      <Animated.View entering={stageEnter} style={styles.layout}>
        <View style={styles.copy}>
          <Eyebrow label="Ready to pair" dot={stageColors.live} />
          <StageText role="headline">{"Put your room\non this TV."}</StageText>
          <StageText role="lead" color={stageColors.textMuted}>
            On your phone, open your room on {hostOf(pairUrl)}, choose TV and enter the code. Or
            scan this:
          </StageText>
          <View style={styles.scan}>
            <QrCode value={pairUrl} size={QR_SIZE} />
            <StageText role="body" color={stageColors.textMuted}>
              Code expires in {clockLabel(secondsUntil(expiresAt, now))}
            </StageText>
          </View>
        </View>
        <HeroCard prop="invite-code-tile" face={<PairingCode code={code} />} />
      </Animated.View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1, flexDirection: "row", gap: 48 },
  copy: { flex: 1, justifyContent: "center", gap: 28 },
  scan: { flexDirection: "row", alignItems: "center", gap: 40, marginTop: 12 },
  code: {
    fontSize: CODE_FONT_SIZE,
    lineHeight: CODE_FONT_SIZE,
    fontWeight: "700",
    letterSpacing: CODE_TRACKING,
  },
});
