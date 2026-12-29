import type { BoardCell, BoardColumn } from "@partyround/game-sdk/screen";
import { stageColors } from "@partyround/display-model";
import { StyleSheet, View } from "react-native";

import { StageText } from "../stage/stage-text.tsx";

const COLUMN_GAP = 20;
const CELL_GAP = 14;
const CELL_RADIUS = 28;
// A long theme shrinks to fit its column rather than wrapping under the others.
const TITLE_SHRINK = 0.6;

const cellLook = {
  open: { box: { backgroundColor: stageColors.cream }, color: stageColors.ink },
  live: { box: { backgroundColor: stageColors.coral }, color: stageColors.text },
  played: {
    box: {
      backgroundColor: stageColors.cardSunken,
      borderWidth: 2,
      borderColor: stageColors.cardBorder,
    },
    color: stageColors.textFaint,
  },
} as const;

function Cell({ cell }: { readonly cell: BoardCell }) {
  const look = cellLook[cell.state];
  return (
    <View style={[styles.cell, look.box]}>
      {cell.state !== "played" && (
        <StageText role="title" color={look.color} numberOfLines={1}>
          {cell.label}
        </StageText>
      )}
    </View>
  );
}

/** A column per theme, a square per price; a played square stays as an empty dark tile. */
export function Board({ columns }: { readonly columns: ReadonlyArray<BoardColumn> }) {
  return (
    <View style={styles.board}>
      {columns.map((column) => (
        <View key={column.title} style={styles.column}>
          <StageText
            role="body"
            color={stageColors.textMuted}
            numberOfLines={1}
            shrinkTo={TITLE_SHRINK}
            style={styles.title}
          >
            {column.title}
          </StageText>
          {column.cells.map((cell) => (
            <Cell key={cell.id} cell={cell} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, flexDirection: "row", gap: COLUMN_GAP },
  column: { flex: 1, gap: CELL_GAP },
  title: { textAlign: "center" },
  cell: {
    flex: 1,
    borderRadius: CELL_RADIUS,
    alignItems: "center",
    justifyContent: "center",
  },
});
