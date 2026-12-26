import { ActivityIndicator, StyleSheet, View } from "react-native";
import { tvColors, tvSpace, TvText } from "@partyround/tv-ui";

import { ScreenFrame } from "../ui/screen-frame.tsx";

type StatusScreenProps = {
  readonly title: string;
  readonly detail: string;
  readonly busy?: boolean;
};

/** A moment between rooms: one sentence of what is happening and, if busy, a spinner. */
export function StatusScreen({ title, detail, busy = false }: StatusScreenProps) {
  return (
    <ScreenFrame>
      <View style={styles.center}>
        {busy && <ActivityIndicator size="large" color={tvColors["foreground-muted"]} />}
        <TvText role="display">{title}</TvText>
        <TvText role="title-2" tone="muted">
          {detail}
        </TvText>
      </View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", gap: tvSpace(6) },
});
