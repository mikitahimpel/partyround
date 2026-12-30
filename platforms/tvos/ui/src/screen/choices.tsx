import type { Choice } from "@partyround/game-sdk/screen";
import { answerColor, stageColors } from "@partyround/display-model";
import { StyleSheet, View } from "react-native";

import { StagePicture } from "../pictures/stage-picture.tsx";
import { Arrive } from "../stage/arrive.tsx";
import { FacePill, inkOn, type PillFace } from "../stage/face-pill.tsx";
import { StageText } from "../stage/stage-text.tsx";

const KEY_SIZE = 72;
const EDGE_WIDTH = 14;
const CARD_RADIUS = 36;
// Four answers stand side by side like the mockup; five or six wrap into rows of three.
const FOUR_ACROSS = 4;
const LABEL_SHRINK = 0.55;
const ARRIVE_STAGGER_MS = 60;
const PICTURE_RADIUS = 24;
const PICTURE_KEY_SIZE = 56;
const PICTURE_LABEL_SHRINK = 0.7;
// Three pills a row: six words make two even rows, big enough to read from the sofa.
const PILL_BASIS = "31%";
const PILL_HEIGHT = 96;
const PILL_SHRINK = 0.6;
const FADED_OPACITY = 0.35;

type Items = { readonly items: ReadonlyArray<Choice> };

function Key({ choice, size }: { readonly choice: Choice; readonly size: number }) {
  return (
    <View
      style={[
        styles.key,
        { width: size, height: size, borderRadius: size / 2 },
        { backgroundColor: answerColor(choice.tone) },
      ]}
    >
      <StageText role="label" style={styles.keyLetter}>
        {choice.key ?? ""}
      </StageText>
    </View>
  );
}

function TextCard({ choice }: { readonly choice: Choice }) {
  return (
    <FacePill
      edge={answerColor(choice.tone)}
      edgeWidth={EDGE_WIDTH}
      radius={CARD_RADIUS}
      style={styles.card}
    >
      <Key choice={choice} size={KEY_SIZE} />
      <StageText role="title" color={stageColors.ink} numberOfLines={2} shrinkTo={LABEL_SHRINK}>
        {choice.label}
      </StageText>
    </FacePill>
  );
}

/** A picture answer: the picture fills the card and the key and label sit under it. */
function PictureCard({ choice }: { readonly choice: Choice }) {
  return (
    <FacePill
      edge={answerColor(choice.tone)}
      edgeWidth={EDGE_WIDTH}
      radius={CARD_RADIUS}
      style={styles.pictureCard}
    >
      {choice.picture !== undefined && (
        <StagePicture image={choice.picture} style={styles.picture} />
      )}
      <View style={styles.caption}>
        <Key choice={choice} size={PICTURE_KEY_SIZE} />
        <StageText
          role="title"
          color={stageColors.ink}
          numberOfLines={1}
          shrinkTo={PICTURE_LABEL_SHRINK}
          style={styles.captionLabel}
        >
          {choice.label}
        </StageText>
      </View>
    </FacePill>
  );
}

/**
 * The answers as cream game-show cards, each keyed and edged in its own colour; once one is
 * chosen or revealed, the rest fade.
 */
export function ChoiceCards({ items }: Items) {
  const basis = items.length <= FOUR_ACROSS ? 0 : "30%";
  const pictures = items.some((item) => item.picture !== undefined);
  return (
    <View style={styles.cards}>
      {items.map((choice, position) => (
        <Arrive
          key={choice.id}
          delayMs={position * ARRIVE_STAGGER_MS}
          style={[styles.cardCell, { flexBasis: basis }, choice.state === "faded" && styles.faded]}
        >
          {pictures ? <PictureCard choice={choice} /> : <TextCard choice={choice} />}
        </Arrive>
      ))}
    </View>
  );
}

const pillFace = (choice: Choice): PillFace => (choice.state === "faded" ? "dark" : "cream");

/** Short answers, three a row; once one is chosen it stands out and the rest fade. */
export function ChoicePills({ items }: Items) {
  return (
    <View style={styles.pills}>
      {items.map((choice, position) => {
        const face = pillFace(choice);
        return (
          <Arrive key={choice.id} delayMs={position * ARRIVE_STAGGER_MS} style={styles.pillCell}>
            <FacePill
              edge={answerColor(choice.tone)}
              face={face}
              style={[styles.pill, choice.state === "faded" && styles.faded]}
            >
              <StageText role="title" color={inkOn(face)} numberOfLines={1} shrinkTo={PILL_SHRINK}>
                {choice.label}
              </StageText>
            </FacePill>
          </Arrive>
        );
      })}
    </View>
  );
}

/** One wide card in place of answers, like "Type your answer on your phone". */
export function Placard({ text }: { readonly text: string }) {
  return (
    <FacePill
      edge={stageColors.gold}
      edgeWidth={EDGE_WIDTH}
      radius={CARD_RADIUS}
      style={styles.placard}
    >
      <StageText role="title" color={stageColors.ink}>
        {text}
      </StageText>
    </FacePill>
  );
}

const styles = StyleSheet.create({
  cards: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 24 },
  cardCell: { flexGrow: 1 },
  card: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 36,
    paddingVertical: 30,
  },
  key: { alignItems: "center", justifyContent: "center" },
  keyLetter: { fontWeight: "900" },
  pictureCard: { flex: 1, gap: 16, padding: 16, paddingBottom: 20 },
  picture: { flex: 1, width: "100%", borderRadius: PICTURE_RADIUS },
  caption: { flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 8 },
  captionLabel: { flex: 1 },
  placard: { flex: 1, alignItems: "center", justifyContent: "center" },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 20 },
  pillCell: { flexBasis: PILL_BASIS, flexGrow: 1 },
  pill: {
    height: PILL_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  faded: { opacity: FADED_OPACITY },
});
