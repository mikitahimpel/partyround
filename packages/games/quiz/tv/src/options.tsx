import type { PublicQuizQuestion } from "@partyround/schema";
import { answerColor, Arrive, FacePill, stageColors, StageText } from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

const OPTION_KEYS = ["A", "B", "C", "D", "E", "F"] as const;
const KEY_SIZE = 72;
const EDGE_WIDTH = 14;
const CARD_RADIUS = 36;
// Four answers stand side by side like the mockup; five or six wrap into rows of three.
const FOUR_ACROSS = 4;
const LABEL_SHRINK = 0.55;
const LABEL_STAGGER_MS = 60;

export const optionKey = (position: number): string =>
  OPTION_KEYS[position] ?? String(position + 1);

function Option({ label, position }: { readonly label: string; readonly position: number }) {
  const edge = answerColor(position);
  return (
    <FacePill edge={edge} edgeWidth={EDGE_WIDTH} radius={CARD_RADIUS} style={styles.card}>
      <View style={[styles.key, { backgroundColor: edge }]}>
        <StageText role="label" style={styles.keyLetter}>
          {optionKey(position)}
        </StageText>
      </View>
      <StageText role="title" color={stageColors.ink} numberOfLines={2} shrinkTo={LABEL_SHRINK}>
        {label}
      </StageText>
    </FacePill>
  );
}

function TypedAnswer() {
  return (
    <FacePill
      edge={stageColors.gold}
      edgeWidth={EDGE_WIDTH}
      radius={CARD_RADIUS}
      style={styles.typed}
    >
      <StageText role="title" color={stageColors.ink}>
        Type your answer on your phone
      </StageText>
    </FacePill>
  );
}

/** The answers as cream game-show cards, each keyed and edged in its own colour. */
export function Options({ question }: { readonly question: PublicQuizQuestion }) {
  if (question.options.length === 0) {
    return <TypedAnswer />;
  }
  const basis = question.options.length <= FOUR_ACROSS ? 0 : "30%";
  return (
    <View style={styles.grid}>
      {question.options.map((option, position) => (
        <Arrive
          key={option.id}
          delayMs={position * LABEL_STAGGER_MS}
          style={[styles.cell, { flexBasis: basis }]}
        >
          <Option label={option.label} position={position} />
        </Arrive>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 24 },
  cell: { flexGrow: 1 },
  card: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 36,
    paddingVertical: 30,
  },
  key: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: KEY_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  keyLetter: { fontWeight: "900" },
  typed: { flex: 1, alignItems: "center", justifyContent: "center" },
});
