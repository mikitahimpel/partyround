import { Footer } from "@partyround/game-sdk/screen";
import {
  playerColor,
  seatName,
  seatRow,
  signedPoints,
  stageColors,
  type Seats,
} from "@partyround/display-model";
import { StyleSheet, View } from "react-native";

import { Arrive } from "../stage/arrive.tsx";
import { FacePill } from "../stage/face-pill.tsx";
import { PlayerTokens } from "../stage/player-tokens.tsx";
import { StageText } from "../stage/stage-text.tsx";

// Room for the tokens beside the note at the bottom of the frame.
const TOKEN_ROW_WIDTH = 1300;
const AWARD_HEIGHT = 84;
const AWARD_STAGGER_MS = 80;

type Tokens = Extract<Footer, { readonly _tag: "Tokens" }>;
type Awards = Extract<Footer, { readonly _tag: "Awards" }>;
type Props<Part> = { readonly part: Part; readonly seats: Seats };

function TokenRow({ part, seats }: Props<Tokens>) {
  const entries = part.tokens.map((token) => ({
    ...seatRow(seats, token.playerId),
    lit: token.lit,
  }));
  return (
    <View style={styles.tokens}>
      <PlayerTokens entries={entries} rowWidth={TOKEN_ROW_WIDTH} />
      <StageText role="body" color={stageColors.textMuted}>
        {part.note}
      </StageText>
    </View>
  );
}

function AwardRow({ part, seats }: Props<Awards>) {
  if (part.awards.length === 0) {
    return (
      <StageText role="lead" color={stageColors.textMuted}>
        {part.empty}
      </StageText>
    );
  }
  return (
    <View style={styles.awards}>
      {part.awards.map((award, index) => (
        <Arrive key={award.playerId} delayMs={index * AWARD_STAGGER_MS}>
          <FacePill
            edge={playerColor(seats, award.playerId)}
            radius={AWARD_HEIGHT / 2}
            style={styles.award}
          >
            <StageText role="chip" color={stageColors.ink}>
              {seatName(seats, award.playerId)}
            </StageText>
            <StageText role="chip" color={stageColors.gold} style={styles.points}>
              {signedPoints(award.points)}
            </StageText>
          </FacePill>
        </Arrive>
      ))}
    </View>
  );
}

/** The row along the bottom of the frame: who has acted, or who scored. */
export function FooterRow({ footer, seats }: { readonly footer: Footer; readonly seats: Seats }) {
  return (
    <View style={styles.footer}>
      {Footer.$match(footer, {
        Tokens: (part) => <TokenRow part={part} seats={seats} />,
        Awards: (part) => <AwardRow part={part} seats={seats} />,
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { marginTop: "auto" },
  tokens: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  awards: { flexDirection: "row", gap: 18 },
  award: {
    height: AWARD_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 30,
  },
  points: { fontWeight: "900" },
});
