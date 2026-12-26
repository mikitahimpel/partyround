import { CLUES_PER_ROUND } from "@partyround/game-signal";
import { tvColors, tvRadius, tvSpace, TvText } from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

// Three a row: six candidates make two even rows, big enough to read from the sofa.
const CANDIDATE_BASIS = "31%";
const SLOT_BORDER_WIDTH = 3;

type CandidatesProps = {
  readonly words: ReadonlyArray<string>;
  readonly targetIndex?: number;
};

export function Candidates({ words, targetIndex }: CandidatesProps) {
  return (
    <View style={styles.grid}>
      {words.map((word, index) => (
        <View
          key={word}
          style={[
            styles.candidate,
            index === targetIndex && styles.target,
            targetIndex !== undefined && index !== targetIndex && styles.faded,
          ]}
        >
          <TvText
            role="title-2"
            numberOfLines={1}
            tone={index === targetIndex ? "inverse" : "default"}
          >
            {word}
          </TvText>
        </View>
      ))}
    </View>
  );
}

const slots = Array.from({ length: CLUES_PER_ROUND }, (_, index) => index);

/** Clues appear one by one; empty slots show how many are still to come. */
export function Clues({ clues }: { readonly clues: ReadonlyArray<string> }) {
  return (
    <View style={styles.clues}>
      {slots.map((slot) => {
        const clue = clues[slot];
        return (
          <View key={slot} style={[styles.clue, clue === undefined && styles.pending]}>
            <TvText role="title-1" tone={clue === undefined ? "subtle" : "accent"}>
              {clue ?? `Clue ${slot + 1}`}
            </TvText>
          </View>
        );
      })}
    </View>
  );
}

const FADED_OPACITY = 0.35;

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: tvSpace(3) },
  candidate: {
    flexBasis: CANDIDATE_BASIS,
    flexGrow: 1,
    alignItems: "center",
    paddingVertical: tvSpace(4),
    paddingHorizontal: tvSpace(4),
    borderRadius: tvRadius("2xl"),
    backgroundColor: tvColors.surface,
  },
  target: { backgroundColor: tvColors.primary },
  faded: { opacity: FADED_OPACITY },
  clues: { flexDirection: "row", gap: tvSpace(4) },
  clue: {
    flex: 1,
    alignItems: "center",
    paddingVertical: tvSpace(4),
    borderRadius: tvRadius("2xl"),
    borderWidth: SLOT_BORDER_WIDTH,
    borderColor: tvColors["accent-soft"],
    backgroundColor: tvColors["accent-soft"],
  },
  pending: {
    borderStyle: "dashed",
    borderColor: tvColors["border-strong"],
    backgroundColor: "transparent",
  },
});
