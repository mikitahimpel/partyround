import { CLUES_PER_ROUND, LOCK_POINTS } from "@partyround/game-signal";
import {
  answerColor,
  Arrive,
  FacePill,
  inkOn,
  type PillFace,
  stageColors,
  StageText,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

// Three a row: six candidates make two even rows, big enough to read from the sofa.
const CANDIDATE_BASIS = "31%";
const CANDIDATE_HEIGHT = 96;
const WORD_SHRINK = 0.6;
const FADED_OPACITY = 0.35;
const CLUE_WIDTH = 360;
const CLUE_HEIGHT = 170;
const CLUE_RADIUS = 36;
// Dealt cards fan out a little, like the website's clue illustration.
const CLUE_TILT_DEGREES = [-4, 0, 4];
const BADGE_HEIGHT = 46;
const ARRIVE_STAGGER_MS = 60;

type CandidatesProps = {
  readonly words: ReadonlyArray<string>;
  readonly targetIndex?: number;
};

const candidateFace = (index: number, targetIndex: number | undefined): PillFace =>
  targetIndex === undefined || index === targetIndex ? "cream" : "dark";

/** The six words in play; once the round is over the signal stands out and the rest fade. */
export function Candidates({ words, targetIndex }: CandidatesProps) {
  return (
    <View style={styles.grid}>
      {words.map((word, index) => {
        const face = candidateFace(index, targetIndex);
        const faded = targetIndex !== undefined && index !== targetIndex;
        return (
          <Arrive key={word} delayMs={index * ARRIVE_STAGGER_MS} style={styles.cell}>
            <FacePill
              edge={answerColor(index)}
              face={face}
              style={[styles.candidate, faded && styles.faded]}
            >
              <StageText role="title" color={inkOn(face)} numberOfLines={1} shrinkTo={WORD_SHRINK}>
                {word}
              </StageText>
            </FacePill>
          </Arrive>
        );
      })}
    </View>
  );
}

const slots = Array.from({ length: CLUES_PER_ROUND }, (_, index) => index);

const pointsFor = (slot: number): number =>
  LOCK_POINTS[(slot + 1) as keyof typeof LOCK_POINTS] ?? 0;

function ClueCard({ slot, clue }: { readonly slot: number; readonly clue: string | undefined }) {
  const dealt = clue !== undefined;
  const tilt = CLUE_TILT_DEGREES[slot] ?? 0;
  return (
    <View
      style={[
        styles.clue,
        dealt ? styles.dealt : styles.pending,
        { transform: [{ rotate: `${tilt}deg` }] },
      ]}
    >
      <View style={styles.clueTop}>
        <StageText role="body" color={dealt ? stageColors.inkMuted : stageColors.textFaint}>
          Clue {slot + 1}
        </StageText>
        <View style={[styles.badge, dealt ? styles.badgeDealt : styles.badgePending]}>
          <StageText role="body" color={dealt ? stageColors.text : stageColors.textMuted}>
            +{pointsFor(slot)}
          </StageText>
        </View>
      </View>
      <StageText
        role="title"
        color={dealt ? stageColors.ink : stageColors.textFaint}
        numberOfLines={1}
        shrinkTo={WORD_SHRINK}
      >
        {clue ?? "···"}
      </StageText>
    </View>
  );
}

/** Clues are dealt one by one, each worth less than the last; empty cards show what is to come. */
export function Clues({ clues }: { readonly clues: ReadonlyArray<string> }) {
  return (
    <View style={styles.clues}>
      {slots.map((slot) => (
        <ClueCard key={slot} slot={slot} clue={clues[slot]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 20 },
  cell: { flexBasis: CANDIDATE_BASIS, flexGrow: 1 },
  faded: { opacity: FADED_OPACITY },
  candidate: {
    height: CANDIDATE_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  clues: { flexDirection: "row", justifyContent: "center", gap: 40 },
  clue: {
    width: CLUE_WIDTH,
    height: CLUE_HEIGHT,
    borderRadius: CLUE_RADIUS,
    paddingHorizontal: 28,
    paddingVertical: 20,
    justifyContent: "space-between",
  },
  dealt: { backgroundColor: stageColors.cream },
  pending: {
    backgroundColor: stageColors.card,
    borderWidth: 2,
    borderColor: stageColors.cardBorder,
  },
  clueTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  badge: {
    height: BADGE_HEIGHT,
    paddingHorizontal: 18,
    borderRadius: BADGE_HEIGHT / 2,
    justifyContent: "center",
  },
  badgeDealt: { backgroundColor: stageColors.coral },
  badgePending: { backgroundColor: stageColors.pillDark },
});
