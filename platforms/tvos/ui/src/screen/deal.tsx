import type { DealCard } from "@partyround/game-sdk/screen";
import { stageColors } from "@partyround/display-model";
import { StyleSheet, View } from "react-native";

import { StageText } from "../stage/stage-text.tsx";
import { materialShadow } from "../stage/material.tsx";

// The same three columns and gutter as the word pills underneath (choices.tsx).
const CARD_BASIS = "31%";
const ROW_GAP = 20;
// Extra space below keeps the clues reading as their own row, not a third row of words.
const ROW_SEPARATION = 12;
const CARD_HEIGHT = 170;
const CARD_RADIUS = 36;
const VALUE_SHRINK = 0.6;
const BADGE_HEIGHT = 46;
const FACE_DOWN = "···";

function Card({ card }: { readonly card: DealCard }) {
  const dealt = card.value !== undefined;
  return (
    <View style={[styles.card, dealt ? styles.dealt : styles.pending]}>
      <View style={styles.top}>
        <StageText role="body" color={dealt ? stageColors.inkMuted : stageColors.textMuted}>
          {card.caption}
        </StageText>
        <View style={[styles.badge, dealt ? styles.badgeDealt : styles.badgePending]}>
          <StageText role="body" color={dealt ? stageColors.text : stageColors.textMuted}>
            {card.badge}
          </StageText>
        </View>
      </View>
      <StageText
        role="title"
        color={dealt ? stageColors.ink : stageColors.textMuted}
        numberOfLines={1}
        shrinkTo={VALUE_SHRINK}
      >
        {card.value ?? FACE_DOWN}
      </StageText>
    </View>
  );
}

/** Cards dealt one by one into a row on the word grid's columns; the rest lie face down. */
export function Deal({ cards }: { readonly cards: ReadonlyArray<DealCard> }) {
  return (
    <View style={styles.row}>
      {cards.map((card, slot) => (
        <Card key={slot} card={card} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: ROW_GAP, marginBottom: ROW_SEPARATION },
  card: {
    flexBasis: CARD_BASIS,
    flexGrow: 1,
    height: CARD_HEIGHT,
    borderRadius: CARD_RADIUS,
    paddingHorizontal: 28,
    paddingVertical: 20,
    justifyContent: "space-between",
  },
  dealt: { backgroundColor: stageColors.cream },
  pending: {
    backgroundColor: stageColors.card,
    boxShadow: materialShadow("surface"),
  },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  badge: {
    height: BADGE_HEIGHT,
    paddingHorizontal: 18,
    borderRadius: BADGE_HEIGHT / 2,
    justifyContent: "center",
  },
  badgeDealt: { backgroundColor: stageColors.coral },
  badgePending: { backgroundColor: stageColors.pillDark },
});
