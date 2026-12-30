import type { GridCell, GridColumn, Standings } from "@partyround/game-sdk/screen";
import {
  boardRows,
  rankedRows,
  stageColors,
  standingsBoard,
  type Seats,
} from "@partyround/display-model";
import { StyleSheet, View } from "react-native";

import { StageText } from "../stage/stage-text.tsx";
import { StandingPill } from "../stage/standing-pill.tsx";

const COLUMN_GAP = 16;
const CELL_GAP = 12;
const TITLE_HEIGHT = 96;
const CELL_RADIUS = 24;
const TITLE_SHRINK = 0.55;
// Compact pills, so a full table of contestants fits beside the board at 1080p.
const STANDING_HEIGHT = 64;
const STANDING_GAP = 12;
const STANDINGS_WIDTH = 400;
const BOARD_GAP = 40;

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

type GridProps = {
  readonly columns: ReadonlyArray<GridColumn>;
  readonly standings?: Standings | undefined;
  readonly seats: Seats;
};

/**
 * Columns of cells under their titles; spent cells stay as empty slots, the one in play
 * lights. The scores, when given, stand beside the board.
 */
export function Grid({ columns, standings, seats }: GridProps) {
  const rows =
    standings === undefined ? [] : rankedRows(boardRows(standingsBoard(standings, seats)));
  return (
    <View style={styles.board}>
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
      {rows.length > 0 && (
        <View style={styles.standings}>
          {rows.map((row) => (
            <StandingPill key={row.id} row={row} height={STANDING_HEIGHT} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, flexDirection: "row", gap: BOARD_GAP },
  grid: { flex: 1, flexDirection: "row", gap: COLUMN_GAP },
  // Starts level with the first row of cells, under the column titles.
  standings: {
    width: STANDINGS_WIDTH,
    gap: STANDING_GAP,
    paddingTop: TITLE_HEIGHT + CELL_GAP,
  },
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
