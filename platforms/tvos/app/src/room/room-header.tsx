import { Eyebrow, Mark, stageColors, stageMarkSize, StageText } from "@partyround/tvos-ui";
import { StyleSheet, View } from "react-native";

import { type DotTone, HeaderSide, type RoomHeaderModel } from "@partyround/client-display";

const dotColors: Readonly<Record<DotTone, string>> = {
  game: stageColors.coral,
  live: stageColors.live,
  warning: stageColors.warning,
  danger: stageColors.danger,
};

/** The PartyRound mark and name that open a screen's top row. */
export function Brand() {
  return (
    <View style={styles.brand}>
      <Mark name="partyround" size={stageMarkSize.brand} />
      <StageText role="brand">PartyRound</StageText>
    </View>
  );
}

function JoinNote({ label, code }: { readonly label: string; readonly code: string }) {
  return (
    <StageText role="caption" color={stageColors.textMuted}>
      {label}{" "}
      <StageText role="caption" mono style={styles.code}>
        {code}
      </StageText>
    </StageText>
  );
}

const renderSide = HeaderSide.$match({
  Brand: () => <Brand />,
  Label: ({ label, dot }) => <Eyebrow label={label} dot={dotColors[dot]} />,
  Game: ({ label, mode }) => <Eyebrow label={label} mark={mode} />,
  Join: ({ label, code }) => <JoinNote label={label} code={code} />,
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
  brand: { flexDirection: "row", alignItems: "center", gap: 12 },
  code: { fontWeight: "700" },
});
