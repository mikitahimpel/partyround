import { useAtomValue } from "@effect/atom-react";
import {
  clockLabel,
  Eyebrow,
  fitCodeSize,
  heroFaceWidth,
  QrCode,
  secondsUntil,
  stageColors,
  stageEnter,
  StageText,
} from "@partyround/tvos-ui";
import { AsyncResult } from "effect/reactivity";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { HeaderSide, hostOf, nowAtom } from "@partyround/client-display";
import { useTvCopy } from "../i18n/use-tv-copy.ts";
import { RoomHeader } from "../room/room-header.tsx";
import { HeroCard } from "../ui/hero-card.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";

const QR_SIZE = 220;
// The code fills about half the tile's screen height, like a label on a real tile.
const CODE_FONT_SIZE = 150;
// Wide tracking keeps similar glyphs (8/B, 0/O) apart when read from the sofa.
const CODE_TRACKING = 8;

const headerOf = (device: string) => ({
  left: HeaderSide.Brand(),
  right: HeaderSide.Label({ label: device, dot: "game" }),
});

type PairingScreenProps = {
  readonly code: string;
  readonly pairUrl: string;
  readonly expiresAt: number;
};

function PairingCode({ code }: { readonly code: string }) {
  return (
    <StageText role="hero" mono color={stageColors.ink} numberOfLines={1} style={codeStyle(code)}>
      {code}
    </StageText>
  );
}

export function PairingScreen({ code, pairUrl, expiresAt }: PairingScreenProps) {
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => Date.now());
  const copy = useTvCopy().pairing;
  return (
    <ScreenFrame header={<RoomHeader header={headerOf(copy.device)} />}>
      <Animated.View entering={stageEnter} style={styles.layout}>
        <View style={styles.copy}>
          <Eyebrow label={copy.eyebrow} dot={stageColors.live} />
          <StageText role="headline">{copy.headline}</StageText>
          <StageText role="lead" color={stageColors.textMuted}>
            {copy.instructions(hostOf(pairUrl))}
          </StageText>
          <View style={styles.scan}>
            <QrCode value={pairUrl} size={QR_SIZE} />
            <StageText role="body" color={stageColors.textMuted}>
              {copy.expiresIn(clockLabel(secondsUntil(expiresAt, now)))}
            </StageText>
          </View>
        </View>
        <HeroCard prop="invite-code-tile" face={<PairingCode code={code} />} />
      </Animated.View>
    </ScreenFrame>
  );
}

// A longer pairing code shrinks to stay on the tile's face.
const codeStyle = (code: string) => {
  const size = fitCodeSize({
    code,
    width: heroFaceWidth("invite-code-tile"),
    size: CODE_FONT_SIZE,
    tracking: CODE_TRACKING,
  });
  return {
    fontSize: size,
    lineHeight: size,
    fontWeight: "700",
    letterSpacing: CODE_TRACKING,
  } as const;
};

const styles = StyleSheet.create({
  layout: { flex: 1, flexDirection: "row", gap: 48 },
  copy: { flex: 1, justifyContent: "center", gap: 28 },
  scan: { flexDirection: "row", alignItems: "center", gap: 40, marginTop: 12 },
});
