import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { fitProp } from "@partyround/display-model";
import { Prop } from "../props/prop.tsx";
import { itemEnter, useSpringTo } from "./motion.ts";
import { StageText } from "./stage-text.tsx";
import { TOKEN_GAP, tokenWidthFor } from "@partyround/display-model";

export interface TokenEntry {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  /** Lit once the player has done what the stage waits for (answered, written, locked in). */
  readonly lit: boolean;
}

const UNLIT_OPACITY = 0.35;
const NAME_SHRINK = 0.75;

// The name sits under the token in the player's colour: the plate on the prop is too small
// to read a name from the sofa, and the colour ties the token to the player's seat.
function Token({ entry, width }: { readonly entry: TokenEntry; readonly width: number }) {
  const opacity = useSpringTo(entry.lit ? 1 : UNLIT_OPACITY);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const box = fitProp("player-name-token", { width, height: width });
  return (
    <Animated.View entering={itemEnter}>
      <Animated.View style={[styles.token, { width }, fade]}>
        <Prop name="player-name-token" box={box} />
        <StageText role="chip" color={entry.color} numberOfLines={1} shrinkTo={NAME_SHRINK}>
          {entry.name}
        </StageText>
      </Animated.View>
    </Animated.View>
  );
}

type PlayerTokensProps = {
  readonly entries: ReadonlyArray<TokenEntry>;
  readonly rowWidth: number;
};

/** One token per player, lit as each one acts: the room's progress at a glance. */
export function PlayerTokens({ entries, rowWidth }: PlayerTokensProps) {
  const width = tokenWidthFor(entries.length, rowWidth);
  return (
    <View style={styles.row}>
      {entries.map((entry) => (
        <Token key={entry.id} entry={entry} width={width} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: TOKEN_GAP },
  token: { alignItems: "center", gap: 6 },
});
