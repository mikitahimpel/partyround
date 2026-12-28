import type { DealCard } from "@partyround/game-sdk/screen";
import { stageColors } from "@partyround/display-model";
import { StyleSheet, View } from "react-native";

import { StageText } from "../stage/stage-text.tsx";

const CARD_WIDTH = 360;
const CARD_HEIGHT = 170;
const CARD_RADIUS = 36;
const VALUE_SHRINK = 0.6;
// Dealt cards fan out a little, like the website's clue illustration.
const TILT_DEGREES = [-4, 0, 4];
const BADGE_HEIGHT = 46;
const FACE_DOWN = "···";

function Card({ card, slot }: { readonly card: DealCard; readonly slot: number }) {
  const dealt = card.value !== undefined;
  const tilt = TILT_DEGREES[slot] ?? 0;
  return (
    <View
      style={[
        styles.card,
        dealt ? styles.dealt : styles.pending,
        { transform: [{ rotate: `${tilt}deg` }] },
      ]}
    >
      <View style={styles.top}>
        <StageText role="body" color={dealt ? stageColors.inkMuted : stageColors.textFaint}>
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
        color={dealt ? stageColors.ink : stageColors.textFaint}
        numberOfLines={1}
        shrinkTo={VALUE_SHRINK}
      >
        {card.value ?? FACE_DOWN}
      </StageText>
    </View>
  );
}

/** Cards dealt one by one into a row; those still to come lie face down. */
export function Deal({ cards }: { readonly cards: ReadonlyArray<DealCard> }) {
  return (
    <View style={styles.row}>
      {cards.map((card, slot) => (
        <Card key={slot} card={card} slot={slot} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "center", gap: 40 },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: CARD_RADIUS,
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
