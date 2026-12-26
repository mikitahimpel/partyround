import type { PublicQuizQuestion } from "@partyround/schema";
import { tvColors, tvRadius, tvSpace, TvText } from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

const OPTION_KEYS = ["A", "B", "C", "D", "E", "F"] as const;
const KEY_SIZE = 80;
// Two options a row: four answers make a 2×2 grid that reads like a game-show board.
const OPTION_BASIS = "48%";

export const optionKey = (position: number): string =>
  OPTION_KEYS[position] ?? String(position + 1);

export function Options({ question }: { readonly question: PublicQuizQuestion }) {
  if (question.options.length === 0) {
    return (
      <TvText role="title-2" tone="muted">
        Type your answer on your phone
      </TvText>
    );
  }
  return (
    <View style={styles.grid}>
      {question.options.map((option, position) => (
        <View key={option.id} style={styles.option}>
          <View style={styles.key}>
            <TvText role="title-2">{optionKey(position)}</TvText>
          </View>
          <TvText role="title-1" numberOfLines={2} style={styles.label}>
            {option.label}
          </TvText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: tvSpace(4) },
  option: {
    flexBasis: OPTION_BASIS,
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: tvSpace(5),
    padding: tvSpace(5),
    borderRadius: tvRadius("2xl"),
    backgroundColor: tvColors.surface,
  },
  key: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: tvRadius("lg"),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tvColors.fill,
  },
  label: { flex: 1 },
});
