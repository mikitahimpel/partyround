import { gridCellKey } from "@partyround/game-sdk";
import type { GridCell, GridColumn, Standings } from "@partyround/game-sdk/screen";
import {
  boardRows,
  rankedRows,
  stageColors,
  standingsBoard,
  type Seats,
} from "@partyround/display-model";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { useSpringTo } from "../stage/motion.ts";
import { StageText } from "../stage/stage-text.tsx";
import { StandingPill } from "../stage/standing-pill.tsx";
import { type GridPick, useGridPicks } from "./grid-picks.tsx";
import { materialShadow } from "../stage/material.tsx";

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
const FOCUSED_SCALE = 1.06;
const RESTING_SCALE = 1;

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

// A cell the host can pick: focusable, lifted and lit under focus like every TV control.
function PickableCell({ cell, pick }: { readonly cell: GridCell; readonly pick: GridPick }) {
  const [focused, setFocused] = useState(false);
  const scale = useSpringTo(focused ? FOCUSED_SCALE : RESTING_SCALE);
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      style={styles.pressable}
      onPress={pick.onPick}
      hasTVPreferredFocus={pick.preferred}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={pick.label}
    >
      <Animated.View style={[styles.cell, focused ? styles.focused : styles.open, lift]}>
        <StageText role="title" color={focused ? stageColors.ink : stageColors.gold}>
          {cell.label}
        </StageText>
      </Animated.View>
    </Pressable>
  );
}

type GridProps = {
  readonly columns: ReadonlyArray<GridColumn>;
  readonly standings?: Standings | undefined;
  readonly seats: Seats;
};

/**
 * Columns of cells under their titles; spent cells stay as empty slots, the one in play
 * lights. The scores, when given, stand beside the board. On a TV linked to the host, the
 * cells the host may pick take focus.
 */
export function Grid({ columns, standings, seats }: GridProps) {
  const picks = useGridPicks();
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
            {column.cells.map((cell, row) => {
              const pick = cell.state === "open" ? picks(gridCellKey(index, row)) : null;
              return pick === null ? (
                <Cell key={row} cell={cell} />
              ) : (
                <PickableCell key={row} cell={cell} pick={pick} />
              );
            })}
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
  },
  pressable: { flex: 1 },
  // A cell is a piece on the board: open on the surface material, lifted to a cream face when
  // focused or picked, and a quiet hollow once played. No borders.
  open: { backgroundColor: stageColors.card, boxShadow: materialShadow("surface") },
  focused: { backgroundColor: stageColors.text, boxShadow: materialShadow("face") },
  picked: { backgroundColor: stageColors.cream, boxShadow: materialShadow("face") },
  played: { backgroundColor: stageColors.cardSunken, boxShadow: [] },
});
