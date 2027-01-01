import { useAtomValue } from "@effect/atom-react";
import {
  clockLabel,
  Eyebrow,
  materialShadow,
  nativeTokens,
  Prop,
  QrCode,
  secondsUntil,
  type Size,
  stageColors,
  stageEnter,
  StageText,
  TV_QR_SIZE,
} from "@partyround/tvos-ui";
import { AsyncResult } from "effect/reactivity";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { hostOf, nowAtom } from "@partyround/client-display";
import { useTvCopy } from "../i18n/use-tv-copy.ts";
import { Brand } from "../room/room-header.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";

// A phone beside a TV: the picture says "pair me", and it carries no code a guest could misread.
const SCENE_PROP = "phone-tv";
const SCENE_BOX: Size = { width: 560, height: 400 };
const SIDE_WIDTH = 700;
const COLUMN_GAP = 60;
// The screen's code reads as a label, not the room-code display face: a guest must not take it
// for the code to join the game with.
const CODE_FONT_SIZE = 64;
const CODE_TRACKING = 6;

type PairingScreenProps = {
  readonly code: string;
  readonly pairUrl: string;
  readonly expiresAt: number;
};

/** The host's way in, and the main thing on screen: the QR their phone's camera opens. */
function HostScan({ pairUrl }: { readonly pairUrl: string }) {
  const copy = useTvCopy().pairing;
  return (
    <View style={styles.scanColumn}>
      <Eyebrow label={copy.eyebrow} dot={stageColors.live} />
      <StageText role="headline" numberOfLines={2}>
        {copy.headline}
      </StageText>
      <StageText role="lead" color={stageColors.textMuted}>
        {copy.scanDetail(hostOf(pairUrl))}
      </StageText>
      <QrCode value={pairUrl} size={TV_QR_SIZE} />
    </View>
  );
}

type ScreenCodeProps = {
  readonly code: string;
  readonly host: string;
  readonly expiresIn: string;
};

/** The screen's code, small and marked as the host's, for a phone without a camera. */
function ScreenCode({ code, host, expiresIn }: ScreenCodeProps) {
  const copy = useTvCopy().pairing;
  return (
    <View style={styles.codePanel}>
      <Eyebrow label={copy.codeTitle} dot={stageColors.textFaint} />
      <StageText role="lead">{copy.codeNote}</StageText>
      <StageText role="label" mono numberOfLines={1} style={styles.code}>
        {code}
      </StageText>
      <StageText role="body" color={stageColors.textMuted}>
        {copy.manual(host)}
      </StageText>
      <StageText role="body" color={stageColors.textMuted}>
        {expiresIn}
      </StageText>
    </View>
  );
}

/**
 * Pairing speaks to the host. Guests read a big pairing code as the room's and tried to join
 * with it, so the QR leads, and the screen's code sits small beside it, marked as the host's.
 */
export function PairingScreen({ code, pairUrl, expiresAt }: PairingScreenProps) {
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => Date.now());
  const copy = useTvCopy().pairing;
  const expiresIn = copy.expiresIn(clockLabel(secondsUntil(expiresAt, now)));
  return (
    <ScreenFrame header={<Brand />}>
      <Animated.View entering={stageEnter} style={styles.layout}>
        <HostScan pairUrl={pairUrl} />
        <View style={styles.side}>
          <Prop name={SCENE_PROP} box={SCENE_BOX} />
          <ScreenCode code={code} host={hostOf(pairUrl)} expiresIn={expiresIn} />
        </View>
      </Animated.View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1, flexDirection: "row", alignItems: "center", gap: COLUMN_GAP },
  scanColumn: { flex: 1, gap: 24 },
  side: { width: SIDE_WIDTH, alignItems: "center", gap: 24 },
  // The surface material as a single view sized to its content: Material's inner box grows to
  // fill, which stretched this panel to the foot of the screen.
  codePanel: {
    width: SIDE_WIDTH,
    padding: 32,
    gap: 12,
    borderRadius: nativeTokens.radius.surface,
    backgroundColor: stageColors.cardRaised,
    boxShadow: materialShadow("surface"),
  },
  code: {
    fontSize: CODE_FONT_SIZE,
    lineHeight: CODE_FONT_SIZE * 1.1,
    fontWeight: "700",
    letterSpacing: CODE_TRACKING,
  },
});
