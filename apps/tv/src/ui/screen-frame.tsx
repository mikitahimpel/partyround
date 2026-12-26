import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { tvColors, tvSafeArea } from "@partyround/tv-ui";

type ScreenFrameProps = {
  readonly header?: ReactNode;
  readonly children: ReactNode;
};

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
    backgroundColor: tvColors.background,
    paddingTop: tvSafeArea.top,
    paddingBottom: tvSafeArea.bottom,
    paddingHorizontal: tvSafeArea.horizontal,
  },
  body: { flex: 1 },
});
