import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { stageColors, tvSafeArea } from "@partyround/tvos-ui";

// Room between the header row and the stage under it, from the mockups.
const HEADER_GAP = 36;

type ScreenFrameProps = {
  readonly header?: ReactNode;
  readonly children: ReactNode;
};

/** The 1920×1080 canvas: the warm ground, inset by the tvOS safe area. */
export function ScreenFrame({ header, children }: ScreenFrameProps) {
  return (
    <View style={styles.screen}>
      {header}
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: HEADER_GAP,
    backgroundColor: stageColors.ground,
    paddingTop: tvSafeArea.top,
    paddingBottom: tvSafeArea.bottom,
    paddingHorizontal: tvSafeArea.horizontal,
  },
  body: { flex: 1 },
});
