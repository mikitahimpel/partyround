import {
  type Board,
  type BoardMark,
  type BoardRow,
  boardRows,
  SeatDisc,
  tvColors,
  tvRadius,
  tvSpace,
  TvText,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import { enterSpring } from "@partyround/tv-ui";

const DISC_SIZE = 36;
// The rail fits this many rows at 3 m; a larger table still sees the leaders.
const MAX_ROWS = 8;

const MARK_LABELS: Readonly<Record<BoardMark, string>> = { turn: "Turn", done: "✓", none: "" };

const reorder = LinearTransition.springify()
  .dampingRatio(enterSpring.dampingRatio)
  .duration(enterSpring.duration);

function Row({ row }: { readonly row: BoardRow }) {
  return (
    <Animated.View layout={reorder} style={[styles.row, row.mark === "turn" && styles.turn]}>
      <SeatDisc color={row.color} size={DISC_SIZE} />
      <TvText role="title-3" numberOfLines={1} style={styles.name}>
        {row.name}
      </TvText>
      <TvText role="title-3" tone={row.mark === "done" ? "success" : "accent"}>
        {MARK_LABELS[row.mark]}
      </TvText>
      {row.points !== null && (
        <TvText role="title-3" style={styles.points}>
          {row.points}
        </TvText>
      )}
    </Animated.View>
  );
}

export function BoardList({ board }: { readonly board: Board }) {
  return (
    <View style={styles.list}>
      {boardRows(board)
        .slice(0, MAX_ROWS)
        .map((row) => (
          <Row key={row.id} row={row} />
        ))}
    </View>
  );
}

const POINTS_WIDTH = 72;

const styles = StyleSheet.create({
  list: { gap: tvSpace(2) },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: tvSpace(3),
    paddingHorizontal: tvSpace(4),
    paddingVertical: tvSpace(3),
    borderRadius: tvRadius("xl"),
    backgroundColor: tvColors.surface,
  },
  turn: { backgroundColor: tvColors["accent-soft"] },
  name: { flex: 1 },
  points: { width: POINTS_WIDTH, textAlign: "right", fontVariant: ["tabular-nums"] },
});
