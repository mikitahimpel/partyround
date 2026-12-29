import type { GridCell, GridColumn } from "@partyround/game-sdk/screen";
import { stageColors } from "@partyround/display-model";
import { StyleSheet, View } from "react-native";

import { StageText } from "../stage/stage-text.tsx";

const COLUMN_GAP = 16;
const CELL_GAP = 12;
const TITLE_HEIGHT = 96;
const CELL_RADIUS = 24;
const TITLE_SHRINK = 0.55;

function Cell({ cell }: { readonly cell: GridCell }) {
  const played = cell.state === "played";
  const picked = cell.state === "picked";
  return (
    <View style={[styles.cell, played ? styles.played : picked ? styles.picked : styles.open]}>
      {!played && (
        <StageText role="title" color={picked ? stageColors.ink : stageColors.gold}>
          {cell.label}
        </StageText>
      )}
    </View>
  );
}

/** Columns of cells under their titles; spent cells stay as empty slots, the one in play lights. */
export function Grid({ columns }: { readonly columns: ReadonlyArray<GridColumn> }) {
  return (
    <View style={styles.grid}>
      {columns.map((column, index) => (
        <View key={`${column.title}-${index}`} style={styles.column}>
          <View style={styles.title}>
            <StageText
              role="body"
              color={stageColors.text}
              numberOfLines={2}
              shrinkTo={TITLE_SHRINK}
            >
              {column.title}
            </StageText>
          </View>
          {column.cells.map((cell, row) => (
            <Cell key={row} cell={cell} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flex: 1, flexDirection: "row", gap: COLUMN_GAP },
  column: { flex: 1, gap: CELL_GAP },
  title: { height: TITLE_HEIGHT, alignItems: "center", justifyContent: "center" },
  cell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: CELL_RADIUS,
    borderWidth: 2,
  },
  open: { backgroundColor: stageColors.card, borderColor: stageColors.cardBorder },
  picked: { backgroundColor: stageColors.cream, borderColor: stageColors.gold },
  played: { backgroundColor: "transparent", borderColor: stageColors.cardBorder },
});
