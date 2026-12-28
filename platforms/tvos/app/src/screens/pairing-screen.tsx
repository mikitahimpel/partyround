import { useAtomValue } from "@effect/atom-react";
import {
  clockLabel,
  Eyebrow,
  faceSizeIn,
  fitCodeOnFace,
  Prop,
  QrCode,
  secondsUntil,
  type Size,
  stageColors,
  stageEnter,
  StageText,
} from "@partyround/tvos-ui";
import { AsyncResult } from "effect/reactivity";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { hostOf, nowAtom } from "@partyround/client-display";
import { useTvCopy } from "../i18n/use-tv-copy.ts";
import { Brand } from "../room/room-header.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";

const CODE_PROP = "invite-code-tile";
// Half of the 1740 pt between the 90 pt safe-area sides, less half the gap between the columns.
const CODE_PROP_BOX: Size = { width: 840, height: 610 };
const COLUMN_GAP = 60;
// Big enough for a phone to read from the sofa, about 3 m from a 55-65" screen.
const QR_SIZE = 260;
// The design's size for a short code; longer ones shrink to stay inside the board's face.
const CODE_FONT_SIZE = 150;
// Wide tracking keeps similar glyphs (8/B, 0/O) apart when read from the sofa.
const CODE_TRACKING = 8;
// The address is the one thing to type on the phone, so it reads as large as a title.
const ADDRESS_FONT_SIZE = 56;
const STEP_NUMBER_WIDTH = 56;

type PairingScreenProps = {
  readonly code: string;
  readonly pairUrl: string;
  readonly expiresAt: number;
};

const CODE_FACE = faceSizeIn(CODE_PROP, CODE_PROP_BOX) ?? { width: 0, height: 0 };

// Sized from the measured face, so any code keeps even room around it on the board.
const codeStyle = (code: string) => {
  const size = fitCodeOnFace({
    code,
    face: CODE_FACE,
    size: CODE_FONT_SIZE,
    tracking: CODE_TRACKING,
  });
  return {
    fontSize: size,
    lineHeight: size,
    fontWeight: "700",
    letterSpacing: CODE_TRACKING,
    // Tracking also follows the last glyph; the same space before the first keeps it centred.
    paddingLeft: CODE_TRACKING,
  } as const;
};

function Step({ number, children }: { readonly number: number; readonly children: ReactNode }) {
  return (
    <View style={styles.step}>
      <StageText role="label" color={stageColors.coral} style={styles.stepNumber}>
        {number}
      </StageText>
      <View style={styles.stepText}>{children}</View>
    </View>
  );
}

function Steps({ pairUrl }: { readonly pairUrl: string }) {
  const copy = useTvCopy().pairing;
  return (
    <View style={styles.steps}>
      <Step number={1}>
        <StageText role="lead">{copy.openOnPhone}</StageText>
        <StageText role="hero" numberOfLines={1} style={styles.address}>
          {hostOf(pairUrl)}
        </StageText>
      </Step>
      <Step number={2}>
        <StageText role="lead">{copy.chooseTv}</StageText>
      </Step>
      <Step number={3}>
        <StageText role="lead">{copy.enterCode}</StageText>
      </Step>
    </View>
  );
}

/** The other way in, as one unit: the code to scan, and beside it what scanning does. */
function ScanBlock({ pairUrl }: { readonly pairUrl: string }) {
  const copy = useTvCopy().pairing;
  return (
    <View style={styles.scan}>
      <QrCode value={pairUrl} size={QR_SIZE} />
      <View style={styles.scanText}>
        <StageText role="label">{copy.scanTitle}</StageText>
        <StageText role="lead" color={stageColors.textMuted}>
          {copy.scanDetail(hostOf(pairUrl))}
        </StageText>
      </View>
    </View>
  );
}

function CodeTile({ code, expiresIn }: { readonly code: string; readonly expiresIn: string }) {
  return (
    <View style={styles.codeColumn}>
      <Prop name={CODE_PROP} box={CODE_PROP_BOX}>
        <StageText
          role="hero"
          mono
          color={stageColors.ink}
          numberOfLines={1}
          style={codeStyle(code)}
        >
          {code}
        </StageText>
      </Prop>
      <StageText role="body" color={stageColors.textMuted}>
        {expiresIn}
      </StageText>
    </View>
  );
}

/**
 * What to do, in order, on the left; the code to type on the right. The address and the code are
 * the two largest things on screen, as they are the two things a phone needs.
 */
export function PairingScreen({ code, pairUrl, expiresAt }: PairingScreenProps) {
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => Date.now());
  const copy = useTvCopy().pairing;
  const expiresIn = copy.expiresIn(clockLabel(secondsUntil(expiresAt, now)));
  return (
    <ScreenFrame header={<Brand />}>
      <Animated.View entering={stageEnter} style={styles.layout}>
        <View style={styles.copy}>
          <Eyebrow label={copy.eyebrow} dot={stageColors.live} />
          <StageText role="title">{copy.headline}</StageText>
          <Steps pairUrl={pairUrl} />
          <ScanBlock pairUrl={pairUrl} />
        </View>
        <CodeTile code={code} expiresIn={expiresIn} />
      </Animated.View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1, flexDirection: "row", alignItems: "center", gap: COLUMN_GAP },
  copy: { flex: 1, gap: 32 },
  steps: { gap: 22, marginTop: 8 },
  step: { flexDirection: "row", alignItems: "flex-start" },
  stepNumber: { width: STEP_NUMBER_WIDTH },
  stepText: { flex: 1, gap: 4 },
  address: {
    fontSize: ADDRESS_FONT_SIZE,
    lineHeight: ADDRESS_FONT_SIZE * 1.1,
    fontWeight: "800",
  },
  scan: { flexDirection: "row", gap: 36, marginTop: 12 },
  // The title starts level with the code's top edge and the sentence ends inside its height.
  scanText: { flex: 1, gap: 12 },
  codeColumn: { width: CODE_PROP_BOX.width, alignItems: "center", gap: 16 },
});
