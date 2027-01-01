import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { chooseDisplayRoomAtom, displayOf, displayPairingAtom } from "@partyround/client-session";
import type { LinkedOwner, OwnedRoom } from "@partyround/protocol-display";
import {
  Eyebrow,
  Mark,
  materialShadow,
  nativeTokens,
  stageColors,
  stageEnter,
  StageText,
  tvSafeArea,
  useSpringTo,
} from "@partyround/tvos-ui";
import { Option } from "effect";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { displayedGames, hostOf } from "@partyround/client-display";
import type { TvCopy } from "../i18n/tv-copy.ts";
import { useTvCopy, useTvLocale } from "../i18n/use-tv-copy.ts";
import { Brand } from "../room/room-header.tsx";
import { tvLinks } from "../state/display-atoms.ts";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { inShowOrder, type Standing, standingOf } from "./room-standing.ts";

const CARD_GAP = 30;
const COLUMNS = 3;
// Three cards fill a row exactly between the safe-area sides, so the grid ends where the
// header's Settings capsule does.
const CARD_WIDTH = (1920 - tvSafeArea.horizontal * 2 - CARD_GAP * (COLUMNS - 1)) / COLUMNS;
const CARD_HEIGHT = 300;
const MARK_SIZE = 72;
const STATUS_DOT = 14;
// tvOS lifts the focused card towards the viewer, as its own shelves do.
const FOCUSED_SCALE = 1.06;
const RESTING_SCALE = 1;
// Room around the grid for a lifted card, which a scroll view would otherwise clip.
const LIFT_ROOM = Math.ceil((CARD_WIDTH * (FOCUSED_SCALE - RESTING_SCALE)) / 2) + 8;

const dotColorOf = (standing: Standing): string => {
  if (standing === "playing") return stageColors.live;
  if (standing === "lobby") return stageColors.gold;
  return stageColors.textFaint;
};

function StatusChip({ standing, focused }: { standing: Standing; focused: boolean }) {
  const copy: TvCopy["linked"] = useTvCopy().linked;
  return (
    <View style={[styles.chip, focused && styles.chipFocused]}>
      <View style={[styles.dot, { backgroundColor: dotColorOf(standing) }]} />
      <StageText role="body" color={focused ? stageColors.ink : stageColors.text}>
        {copy.status[standing]}
      </StageText>
    </View>
  );
}

type RoomCardProps = {
  readonly room: OwnedRoom;
  readonly preferredFocus: boolean;
  readonly onChoose: (roomCode: string) => void;
};

/** A room on the card material; focused, it becomes the cream face and lifts. */
function RoomChoice({ room, preferredFocus, onChoose }: RoomCardProps) {
  const locale = useTvLocale();
  const [focused, setFocused] = useState(false);
  const scale = useSpringTo(focused ? FOCUSED_SCALE : RESTING_SCALE);
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const gameTitle = displayedGames[room.mode].title[locale];
  const standing = standingOf(room.status);
  const muted = focused ? stageColors.inkMuted : stageColors.textMuted;
  return (
    <Pressable
      onPress={() => onChoose(room.code)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      hasTVPreferredFocus={preferredFocus}
      accessibilityRole="button"
      accessibilityLabel={`${room.name}, ${gameTitle}, ${room.code}`}
    >
      <Animated.View style={[styles.card, focused && styles.cardFocused, lift]}>
        <View style={styles.top}>
          <Mark name={room.mode} size={MARK_SIZE} />
          <StatusChip standing={standing} focused={focused} />
        </View>
        <StageText
          role="label"
          numberOfLines={2}
          color={focused ? stageColors.ink : stageColors.text}
        >
          {room.name}
        </StageText>
        <View style={styles.meta}>
          <StageText role="chip" mono color={focused ? stageColors.ink : stageColors.text}>
            {room.code}
          </StageText>
          <StageText role="body" color={muted} numberOfLines={1} style={styles.game}>
            {gameTitle}
          </StageText>
        </View>
      </Animated.View>
    </Pressable>
  );
}

type LinkedScreenProps = {
  readonly owner: LinkedOwner;
  readonly rooms: ReadonlyArray<OwnedRoom>;
};

/**
 * A TV linked to a host's account with none of their rooms on it: their rooms as large cards,
 * a game on now first. The list keeps itself current (the pairing loop polls while it shows),
 * and the TV moves on by itself when the host opens a room on their phone.
 */
export function LinkedScreen({ owner, rooms }: LinkedScreenProps) {
  const copy = useTvCopy().linked;
  const display = displayOf(useAtomValue(displayPairingAtom));
  const choose = useAtomSet(chooseDisplayRoomAtom);
  const onChoose = (roomCode: string) =>
    Option.map(display, (credentials) => choose({ display: credentials, roomCode }));
  const shown = inShowOrder(rooms);
  return (
    <ScreenFrame header={<Brand />}>
      <Animated.View entering={stageEnter} style={styles.layout}>
        <View style={styles.heading}>
          <Eyebrow label={copy.eyebrow(owner.name)} dot={stageColors.live} />
          <StageText role="headline">{copy.title}</StageText>
          <StageText role="lead" color={stageColors.textMuted}>
            {copy.detail}
          </StageText>
        </View>
        {shown.length === 0 ? (
          <StageText role="lead">{copy.empty(hostOf(tvLinks.linkPage))}</StageText>
        ) : (
          <ScrollView style={styles.scroller} contentContainerStyle={styles.cards}>
            {shown.map((room, index) => (
              <RoomChoice
                key={room.code}
                room={room}
                preferredFocus={index === 0}
                onChoose={onChoose}
              />
            ))}
          </ScrollView>
        )}
      </Animated.View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1, gap: 40 },
  heading: { gap: 16 },
  // The list scrolls to the screen's bottom edge, so a row below the fold peeks out under it
  // with its corners rather than being cut flat at the safe-area line.
  scroller: { marginHorizontal: -LIFT_ROOM, marginBottom: -tvSafeArea.bottom },
  cards: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: CARD_GAP,
    paddingTop: LIFT_ROOM,
    paddingBottom: LIFT_ROOM + tvSafeArea.bottom,
    paddingHorizontal: LIFT_ROOM,
  },
  // The stage's card: its fill, its corner and its light and shadow, never a border.
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: nativeTokens.radius.surface,
    padding: 32,
    gap: 16,
    backgroundColor: stageColors.cardRaised,
    boxShadow: materialShadow("surface"),
  },
  cardFocused: { backgroundColor: stageColors.cream, boxShadow: materialShadow("face") },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  meta: { marginTop: "auto", flexDirection: "row", alignItems: "baseline", gap: 18 },
  game: { flex: 1 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: nativeTokens.radius.capsule,
    backgroundColor: stageColors.pillDark,
  },
  chipFocused: { backgroundColor: stageColors.text },
  dot: { width: STATUS_DOT, height: STATUS_DOT, borderRadius: STATUS_DOT / 2 },
});
