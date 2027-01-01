import type { Choice } from "@partyround/game-sdk/screen";
import {
  answerColor,
  answerInk,
  type ChoiceFit,
  fitChoices,
  stageColors,
  stageType,
  tvSafeArea,
} from "@partyround/display-model";
import { nativeTokens } from "@partyround/tokens";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { StagePicture } from "../pictures/stage-picture.tsx";
import { Arrive } from "../stage/arrive.tsx";
import { AccentDot, FacePill, inkOn, type PillFace } from "../stage/face-pill.tsx";
import { materialShadow } from "../stage/material.tsx";
import { useSpringTo } from "../stage/motion.ts";
import { StageText } from "../stage/stage-text.tsx";

const KEY_SIZE = 72;
const CARD_RADIUS = 36;
// A text answer is as tall as its key over two lines of its label: growing into the space
// under the question only left the key and the label far apart on an empty face.
const CARD_HEIGHT = 240;
// Two rows of answers are one line each, the key beside the label, so both rows fit the stage.
const ROW_CARD_HEIGHT = 112;
// Four answers stand side by side like the mockup; five or six wrap into rows of three.
const FOUR_ACROSS = 4;
const CARD_GAP = 24;
const CARD_PADDING = 36;
// The stage between the safe-area sides of the 1920 pt canvas.
const STAGE_WIDTH = 1920 - tvSafeArea.horizontal * 2;
// A label never breaks inside a word: its size is chosen so the longest word fits whole, and
// more lines than this end in an ellipsis rather than shrink one card on its own.
const LABEL_LINES = 3;
const ARRIVE_STAGGER_MS = 60;
const PICTURE_RADIUS = 24;
const PICTURE_KEY_SIZE = 56;
const PICTURE_LABEL_SHRINK = 0.7;
// Three pills a row: six words make two even rows, big enough to read from the sofa.
const PILL_BASIS = "31%";
const PILL_HEIGHT = 96;
const PILL_SHRINK = 0.6;
const FADED_OPACITY = 0.35;
const PLACARD_MAX_WIDTH = 1400;

type Items = { readonly items: ReadonlyArray<Choice> };

const isLit = (choice: Choice) => choice.state === "chosen";

/** The answer's letter on a disc of its colour; on a lit answer the colours swap. */
function Key({ choice, size }: { readonly choice: Choice; readonly size: number }) {
  const lit = isLit(choice);
  return (
    <View
      style={[
        styles.key,
        { width: size, height: size, borderRadius: size / 2 },
        { backgroundColor: lit ? stageColors.cream : answerColor(choice.tone) },
      ]}
    >
      <StageText
        role="label"
        color={lit ? answerColor(choice.tone) : undefined}
        style={styles.keyLetter}
      >
        {choice.key ?? ""}
      </StageText>
    </View>
  );
}

/** A right answer takes its own colour for a face; the rest keep the cream. */
const faceFill = (choice: Choice): string | undefined =>
  isLit(choice) ? answerColor(choice.tone) : undefined;

const labelInk = (choice: Choice): string =>
  isLit(choice) ? answerInk(choice.tone) : stageColors.ink;

/**
 * Dims an answer that is out. Its own view, not the arriving cell: the cell's entrance owns
 * that cell's opacity, so a fade set there never showed.
 */
function Dimmed({ faded, children }: { readonly faded: boolean; readonly children: ReactNode }) {
  const opacity = useSpringTo(faded ? FADED_OPACITY : 1);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[styles.dimmed, style]}>{children}</Animated.View>;
}

type TextCardProps = {
  readonly choice: Choice;
  readonly fit: ChoiceFit;
  /** In two rows a card is one line, its key beside its label. */
  readonly rows: boolean;
};

/** A text answer: its key, and under it (or beside it, in rows) its label at the set's size. */
function TextCard({ choice, fit, rows }: TextCardProps) {
  const size = { fontSize: fit.fontSize, lineHeight: Math.round(fit.fontSize * 1.1) };
  return (
    <FacePill
      radius={CARD_RADIUS}
      fill={faceFill(choice)}
      style={[styles.card, rows && styles.rowCard]}
    >
      <Key choice={choice} size={KEY_SIZE} />
      <StageText
        role="title"
        color={labelInk(choice)}
        numberOfLines={LABEL_LINES}
        style={[size, rows && styles.rowLabel]}
      >
        {choice.label}
      </StageText>
    </FacePill>
  );
}

/** A picture answer: the picture fills the card and the key and label sit under it. */
function PictureCard({ choice }: { readonly choice: Choice }) {
  return (
    <FacePill radius={CARD_RADIUS} fill={faceFill(choice)} style={styles.pictureCard}>
      {choice.picture !== undefined && (
        <StagePicture image={choice.picture} style={styles.picture} />
      )}
      <View style={styles.caption}>
        <Key choice={choice} size={PICTURE_KEY_SIZE} />
        <StageText
          role="title"
          color={labelInk(choice)}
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
 * The answers as cream game-show cards, each keyed in its own colour. At the reveal the right
 * one lights up in that colour and the rest fade.
 */
export function ChoiceCards({ items }: Items) {
  const pictures = items.some((item) => item.picture !== undefined);
  // One size for every answer, the largest that keeps the longest word whole, and as many
  // columns as keep it large (fitChoices, shared with the web's /display).
  const fit = fitChoices({
    labels: items.map((item) => item.label),
    width: STAGE_WIDTH,
    gap: CARD_GAP,
    padding: CARD_PADDING,
    size: stageType.title.fontSize,
  });
  const rows = !pictures && fit.columns < items.length && fit.columns <= 2;
  const cellWidth = (STAGE_WIDTH - CARD_GAP * (fit.columns - 1)) / fit.columns;
  const cell = pictures
    ? { flexBasis: items.length <= FOUR_ACROSS ? 0 : "30%" }
    : { flexBasis: cellWidth, flexGrow: 0 };
  return (
    <View style={[pictures ? styles.pictureCards : styles.cards, rows && styles.rowCards]}>
      {items.map((choice, position) => (
        <Arrive
          key={choice.id}
          delayMs={position * ARRIVE_STAGGER_MS}
          style={[styles.cardCell, cell]}
        >
          <Dimmed faded={choice.state === "faded"}>
            {pictures ? (
              <PictureCard choice={choice} />
            ) : (
              <TextCard choice={choice} fit={fit} rows={rows} />
            )}
          </Dimmed>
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
            <Dimmed faded={choice.state === "faded"}>
              <FacePill face={face} style={styles.pill}>
                <AccentDot color={answerColor(choice.tone)} />
                <StageText
                  role="title"
                  color={inkOn(face)}
                  numberOfLines={1}
                  shrinkTo={PILL_SHRINK}
                >
                  {choice.label}
                </StageText>
              </FacePill>
            </Dimmed>
          </Arrive>
        );
      })}
    </View>
  );
}

/**
 * One line in place of answers, like "Type your answer on your phone": a capsule as tall as
 * its line, centred under the question, not a slab filling the stage.
 */
export function Placard({ text }: { readonly text: string }) {
  return (
    <View style={styles.placardRow}>
      <View style={styles.placard}>
        <StageText role="title" color={stageColors.ink} style={styles.placardText}>
          {text}
        </StageText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cards: { flexDirection: "row", flexWrap: "wrap", gap: CARD_GAP },
  pictureCards: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 24 },
  cardCell: { flexGrow: 1 },
  // Grows with its cell but keeps its content's height: a zero basis (flex: 1) measured a
  // wrapped row at no height, and the next row drew over it.
  dimmed: { flexGrow: 1 },
  // Every label starts at the same place, right under its key, whatever its length.
  card: {
    flexGrow: 1,
    minHeight: CARD_HEIGHT,
    gap: 16,
    paddingHorizontal: CARD_PADDING,
    paddingVertical: 30,
  },
  // Two rows keep the stage inside the safe area: tighter than a card standing alone.
  rowCard: {
    minHeight: ROW_CARD_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: 28,
    paddingVertical: 14,
  },
  rowCards: { rowGap: 14 },
  rowLabel: { flex: 1 },
  key: { alignItems: "center", justifyContent: "center" },
  keyLetter: { fontWeight: "900" },
  pictureCard: { flex: 1, gap: 16, padding: 16, paddingBottom: 20 },
  picture: { flex: 1, width: "100%", borderRadius: PICTURE_RADIUS },
  caption: { flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 8 },
  captionLabel: { flex: 1 },
  // The capsule sits in the middle of the room under the question, at its own height.
  placardRow: { flex: 1, alignItems: "center", justifyContent: "center" },
  placardText: { textAlign: "center" },
  // One view on the face material (its light and shadow), not a FacePill: the pill's clipped
  // inner box grows to fill, which stretched this capsule down the stage.
  placard: {
    maxWidth: PLACARD_MAX_WIDTH,
    alignItems: "center",
    paddingHorizontal: 56,
    paddingVertical: 32,
    borderRadius: nativeTokens.radius.hero,
    backgroundColor: stageColors.cream,
    boxShadow: materialShadow("face"),
  },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 20 },
  pillCell: { flexBasis: PILL_BASIS, flexGrow: 1 },
  pill: {
    height: PILL_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
});
