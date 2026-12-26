import { Prop, type PropName, StageCard } from "@partyround/tv-ui";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

// The showcase card of the lobby mockup: 820 pt wide, the prop filling most of it.
export const HERO_CARD_WIDTH = 820;
const PROP_BOX = { width: 720, height: 680 };
// The prop sits a little above centre, leaving the corner for a badge.
const PROP_LIFT = -24;
const BADGE_INSET = 28;

type HeroCardProps = {
  readonly prop: PropName;
  /** Printed on the prop's face. */
  readonly face?: ReactNode;
  /** A small panel in the bottom-right corner, such as the seat count. */
  readonly badge?: ReactNode;
};

export function HeroCard({ prop, face, badge }: HeroCardProps) {
  return (
    <StageCard style={styles.card}>
      <Prop name={prop} box={PROP_BOX} style={styles.prop}>
        {face}
      </Prop>
      {badge !== undefined && <View style={styles.badge}>{badge}</View>}
    </StageCard>
  );
}

const styles = StyleSheet.create({
  card: { width: HERO_CARD_WIDTH, alignSelf: "stretch" },
  prop: { marginTop: PROP_LIFT },
  badge: { position: "absolute", right: BADGE_INSET, bottom: BADGE_INSET },
});
