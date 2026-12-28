import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated from "react-native-reanimated";

import { itemEnter, reorder } from "./motion.ts";

type ArriveProps = {
  /** Staggers items in a row so they land one after another. */
  readonly delayMs?: number;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
};

/**
 * An item that springs in when it appears and slides when its row reorders, so a game's
 * stage gets the shared motion without depending on the animation library itself.
 */
export function Arrive({ delayMs = 0, style, children }: ArriveProps) {
  return (
    <Animated.View entering={itemEnter.delay(delayMs)} layout={reorder} style={style}>
      {children}
    </Animated.View>
  );
}
