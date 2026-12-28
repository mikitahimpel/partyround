import { Eyebrow, stageColors, StageText } from "@partyround/tvos-ui";
import { StyleSheet, View } from "react-native";

import { type DotTone, HeaderSide, type RoomHeaderModel } from "@partyround/client-display";

const BRAND_DOT_SIZE = 18;

const dotColors: Readonly<Record<DotTone, string>> = {
  game: stageColors.coral,
  live: stageColors.live,
  warning: stageColors.warning,
  danger: stageColors.danger,
};

function Brand() {
  return (
    <View style={styles.brand}>
      <View style={styles.brandDot} />
      <StageText role="brand">PartyRound</StageText>
    </View>
  );
}

function JoinNote({ code }: { readonly code: string }) {
  return (
    <StageText role="caption" color={stageColors.textMuted}>
      Join with{" "}
      <StageText role="caption" mono style={styles.code}>
        {code}
      </StageText>
    </StageText>
  );
}

const renderSide = HeaderSide.$match({
  Brand: () => <Brand />,
  Label: ({ label, dot }) => <Eyebrow label={label} dot={dotColors[dot]} />,
  Join: ({ code }) => <JoinNote code={code} />,
  Note: ({ text }) => (
    <StageText role="caption" color={stageColors.textMuted}>
      {text}
    </StageText>
  ),
});

export function RoomHeader({ header }: { readonly header: RoomHeaderModel }) {
  return (
    <View style={styles.header}>
      {renderSide(header.left)}
      {renderSide(header.right)}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brand: { flexDirection: "row", alignItems: "center", gap: 16 },
  brandDot: {
    width: BRAND_DOT_SIZE,
    height: BRAND_DOT_SIZE,
    borderRadius: BRAND_DOT_SIZE / 2,
    backgroundColor: stageColors.coral,
  },
  code: { fontWeight: "700" },
});
