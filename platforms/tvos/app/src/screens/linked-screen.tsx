import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { chooseDisplayRoomAtom, displayOf, displayPairingAtom } from "@partyround/client-session";
import type { LinkedOwner, OwnedRoom } from "@partyround/protocol-display";
import {
  Eyebrow,
  Mark,
  stageColors,
  stageEnter,
  StageText,
  useSpringTo,
} from "@partyround/tvos-ui";
import { Option } from "effect";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { displayedGames, hostOf } from "@partyround/client-display";
import { useTvCopy, useTvLocale } from "../i18n/use-tv-copy.ts";
import { Brand } from "../room/room-header.tsx";
import { tvLinks } from "../state/display-atoms.ts";
import { ScreenFrame } from "../ui/screen-frame.tsx";

// Three cards fill a row between the safe-area sides with room to lift on focus.
const CARD_WIDTH = 540;
const CARD_HEIGHT = 230;
const CARD_RADIUS = 28;
const CARD_GAP = 30;
const MARK_SIZE = 64;
// tvOS lifts the focused card towards the viewer, as its own shelves do.
const FOCUSED_SCALE = 1.06;
const RESTING_SCALE = 1;
// Room around the row for a lifted card, which a scroll view would otherwise clip.
const LIFT_ROOM = Math.ceil((CARD_WIDTH * (FOCUSED_SCALE - RESTING_SCALE)) / 2) + 8;

type RoomCardProps = {
  readonly room: OwnedRoom;
  readonly preferredFocus: boolean;
  readonly onChoose: (roomCode: string) => void;
};

function RoomChoice({ room, preferredFocus, onChoose }: RoomCardProps) {
  const locale = useTvLocale();
  const [focused, setFocused] = useState(false);
  const scale = useSpringTo(focused ? FOCUSED_SCALE : RESTING_SCALE);
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const gameTitle = displayedGames[room.mode].title[locale];
  return (
    <Pressable
      onPress={() => onChoose(room.code)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      hasTVPreferredFocus={preferredFocus}
      accessibilityRole="button"
      accessibilityLabel={`${room.name}, ${gameTitle}`}
    >
      <Animated.View style={[styles.card, focused && styles.cardFocused, lift]}>
        <Mark name={room.mode} size={MARK_SIZE} />
        <View style={styles.cardText}>
          <StageText
            role="label"
            numberOfLines={2}
            color={focused ? stageColors.ink : stageColors.text}
          >
            {room.name}
          </StageText>
          <StageText role="body" color={focused ? stageColors.inkMuted : stageColors.textMuted}>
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
 * A TV linked to a host's account, with none of their rooms open: it offers those rooms, and
 * moves on by itself when the host opens one on their phone.
 */
export function LinkedScreen({ owner, rooms }: LinkedScreenProps) {
  const copy = useTvCopy().linked;
  const display = displayOf(useAtomValue(displayPairingAtom));
  const choose = useAtomSet(chooseDisplayRoomAtom);
  const onChoose = (roomCode: string) =>
    Option.map(display, (credentials) => choose({ display: credentials, roomCode }));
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
        {rooms.length === 0 ? (
          <StageText role="lead">{copy.empty(hostOf(tvLinks.linkPage))}</StageText>
        ) : (
          <ScrollView style={styles.scroller} contentContainerStyle={styles.cards}>
            {rooms.map((room, index) => (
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
  layout: { flex: 1, gap: 48 },
  heading: { gap: 20 },
  scroller: { marginHorizontal: -LIFT_ROOM },
  cards: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: CARD_GAP,
    paddingVertical: LIFT_ROOM,
    paddingHorizontal: LIFT_ROOM,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: CARD_RADIUS,
    padding: 32,
    gap: 20,
    backgroundColor: stageColors.card,
    borderWidth: 2,
    borderColor: stageColors.cardBorder,
  },
  cardFocused: { backgroundColor: stageColors.text, borderColor: stageColors.text },
  cardText: { gap: 6 },
});
