import { StyleSheet, View } from "react-native";

import { tvSpace } from "./theme/index.ts";
import { TvText } from "./tv-text.tsx";

type StageHeadingProps = {
  readonly kicker: string;
  readonly title: string;
};

export function StageHeading({ kicker, title }: StageHeadingProps) {
  return (
    <View style={styles.heading}>
      <TvText role="title-3" tone="accent">
        {kicker}
      </TvText>
      <TvText role="display" numberOfLines={2}>
        {title}
      </TvText>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { gap: tvSpace(2) },
});
