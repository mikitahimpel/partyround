import type { Person } from "@partyround/game-sdk/screen";
import { playerColor, seatName, stageColors, type Seats } from "@partyround/display-model";
import { StyleSheet, View } from "react-native";

import { StagePicture } from "../pictures/stage-picture.tsx";
import { Arrive } from "../stage/arrive.tsx";
import { AccentDot, FacePill, inkOn, type PillFace } from "../stage/face-pill.tsx";
import { StageText } from "../stage/stage-text.tsx";

const DOT_SIZE = 24;
const TURN_RING = 4;
const CARD_RADIUS = 32;
const HIDDEN_SECRET = "?";
const SECRET_SHRINK = 0.6;
const PORTRAIT = { width: 148, height: 111 };
const PORTRAIT_RADIUS = 20;
const PILL_HEIGHT = 84;
// Three cards a row: up to twelve players still fit the frame in four rows.
const CARD_BASIS = "31%";
// Two pills a row beside the showcase's prop card.
const PILL_BASIS = "47%";
const ARRIVE_STAGGER_MS = 50;

type PersonProps = { readonly person: Person; readonly seats: Seats };

function Holder({ name, color, ink }: { name: string; color: string; ink: string }) {
  return (
    <View style={styles.holder}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <StageText role="body" color={ink} numberOfLines={1} style={styles.name}>
        {name}
      </StageText>
    </View>
  );
}

/** A player's secret: cream once it is known, dark with a "?" while hidden, ringed on turn. */
function PersonCard({ person, seats }: PersonProps) {
  const face: PillFace = person.text === undefined ? "dark" : "cream";
  const ink = inkOn(face);
  const color = playerColor(seats, person.playerId);
  return (
    <View style={[styles.ring, person.highlight && styles.turn]}>
      <FacePill face={face} radius={CARD_RADIUS} style={styles.card}>
        {person.picture !== undefined && (
          <StagePicture image={person.picture} style={[styles.portrait, PORTRAIT]} />
        )}
        <View style={styles.copy}>
          <Holder name={seatName(seats, person.playerId)} color={color} ink={ink} />
          <StageText role="label" color={ink} numberOfLines={1} shrinkTo={SECRET_SHRINK}>
            {person.text ?? HIDDEN_SECRET}
          </StageText>
        </View>
      </FacePill>
    </View>
  );
}

/** A player and a note about them, cream once they are done. */
function PersonPill({ person, seats }: PersonProps) {
  const face: PillFace = person.highlight ? "cream" : "dark";
  return (
    <FacePill face={face} style={styles.pill}>
      <AccentDot color={playerColor(seats, person.playerId)} />
      <StageText role="chip" color={inkOn(face)} numberOfLines={1} style={styles.name}>
        {seatName(seats, person.playerId)}
      </StageText>
      <StageText
        role="body"
        color={person.highlight ? stageColors.inkMuted : stageColors.textMuted}
      >
        {person.text ?? ""}
      </StageText>
    </FacePill>
  );
}

type PeopleProps = {
  readonly look: "cards" | "pills";
  readonly entries: ReadonlyArray<Person>;
  readonly seats: Seats;
};

/** Players' cards or pills in a wrapping grid, arriving one after another. */
export function People({ look, entries, seats }: PeopleProps) {
  const Entry = look === "cards" ? PersonCard : PersonPill;
  const basis = look === "cards" ? CARD_BASIS : PILL_BASIS;
  return (
    <View style={styles.grid}>
      {entries.map((person, index) => (
        <Arrive
          key={person.playerId}
          delayMs={index * ARRIVE_STAGGER_MS}
          style={[{ flexBasis: basis }, look === "cards" && styles.fixed]}
        >
          <Entry person={person} seats={seats} />
        </Arrive>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 20 },
  fixed: { flexGrow: 0 },
  ring: {
    borderRadius: CARD_RADIUS + TURN_RING * 2,
    borderWidth: TURN_RING,
    borderColor: "transparent",
    padding: TURN_RING,
  },
  turn: { borderColor: stageColors.coral },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    paddingHorizontal: 28,
    paddingVertical: 22,
  },
  copy: { flex: 1, gap: 8 },
  portrait: { marginLeft: -12, borderRadius: PORTRAIT_RADIUS },
  holder: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: { flexShrink: 1 },
  dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    height: PILL_HEIGHT,
    paddingHorizontal: 28,
  },
});
