import type { Person } from "@partyround/game-sdk/screen";
import { playerColor, seatName, stageColors, type Seats } from "@partyround/display-model";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { StagePicture } from "../pictures/stage-picture.tsx";
import { Prop } from "../props/prop.tsx";
import { Arrive } from "../stage/arrive.tsx";
import { AccentDot, FacePill, inkOn, type PillFace } from "../stage/face-pill.tsx";
import { useSpringTo } from "../stage/motion.ts";
import { StageText } from "../stage/stage-text.tsx";

const DOT_SIZE = 24;
const CARD_RADIUS = 32;
// A hidden role is the mystery token, the size of a line of the role's text.
const HIDDEN_PROP_BOX = { width: 56, height: 56 };
const SECRET_SHRINK = 0.6;
// Whose turn it is lifts toward the room while the others step back; no outline.
const TURN_SCALE = 1.04;
const WAITING_OPACITY = 0.6;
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

type Turn = "none" | "theirs" | "another";

/** On turn a card lifts; while another player has the turn it steps back. */
function TurnLift({ turn, children }: { readonly turn: Turn; readonly children: ReactNode }) {
  const scale = useSpringTo(turn === "theirs" ? TURN_SCALE : 1);
  const opacity = useSpringTo(turn === "another" ? WAITING_OPACITY : 1);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function Secret({ text, ink }: { readonly text: string | undefined; readonly ink: string }) {
  if (text === undefined) return <Prop name="mystery-role-token" box={HIDDEN_PROP_BOX} />;
  return (
    <StageText role="label" color={ink} numberOfLines={1} shrinkTo={SECRET_SHRINK}>
      {text}
    </StageText>
  );
}

/** A player's secret: cream once it is known, dark with the mystery token while hidden. */
function PersonCard({ person, seats, turn }: PersonProps & { readonly turn: Turn }) {
  const face: PillFace = person.text === undefined ? "dark" : "cream";
  const ink = inkOn(face);
  const color = playerColor(seats, person.playerId);
  return (
    <TurnLift turn={turn}>
      <FacePill face={face} radius={CARD_RADIUS} style={styles.card}>
        {person.picture !== undefined && (
          <StagePicture image={person.picture} style={[styles.portrait, PORTRAIT]} />
        )}
        <View style={styles.copy}>
          <Holder name={seatName(seats, person.playerId)} color={color} ink={ink} />
          <Secret text={person.text} ink={ink} />
        </View>
      </FacePill>
    </TurnLift>
  );
}

const turnOf = (person: Person, anyTurn: boolean): Turn => {
  if (person.highlight) return "theirs";
  return anyTurn ? "another" : "none";
};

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

/**
 * Players' cards or pills in a wrapping grid, arriving one after another. Cards are centred, so
 * a short last row sits under the middle rather than leaving the right of the stage empty.
 */
export function People({ look, entries, seats }: PeopleProps) {
  const cards = look === "cards";
  const basis = cards ? CARD_BASIS : PILL_BASIS;
  const anyTurn = cards && entries.some((person) => person.highlight);
  return (
    <View style={[styles.grid, cards && styles.centred]}>
      {entries.map((person, index) => (
        <Arrive
          key={person.playerId}
          delayMs={index * ARRIVE_STAGGER_MS}
          style={[{ flexBasis: basis }, cards && styles.fixed]}
        >
          {cards ? (
            <PersonCard person={person} seats={seats} turn={turnOf(person, anyTurn)} />
          ) : (
            <PersonPill person={person} seats={seats} />
          )}
        </Arrive>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 20 },
  centred: { justifyContent: "center" },
  fixed: { flexGrow: 0 },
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
