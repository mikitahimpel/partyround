import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { stageColors, tvSafeArea } from "@partyround/tvos-ui";

import { SettingsButton } from "../settings/settings-button.tsx";

// Room between the header row and the stage under it, from the mockups.
const HEADER_GAP = 36;
const SETTINGS_GAP = 32;

type ScreenFrameProps = {
  readonly header?: ReactNode;
  /** A row under the stage, such as the host's controls. */
  readonly footer?: ReactNode;
  readonly children: ReactNode;
};

/**
 * The 1920×1080 canvas: the warm ground, inset by the tvOS safe area. Every screen's top row
 * ends in the settings button, so it is in the same place whatever the TV shows.
 */
export function ScreenFrame({ header, footer, children }: ScreenFrameProps) {
  return (
    <View style={styles.screen}>
      <View style={styles.top}>
        <View style={styles.header}>{header}</View>
        <SettingsButton />
      </View>
      <View style={styles.body}>{children}</View>
      {footer}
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
  top: { flexDirection: "row", alignItems: "center", gap: SETTINGS_GAP },
  header: { flex: 1 },
  body: { flex: 1 },
});
