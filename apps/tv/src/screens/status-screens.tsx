import { PropMoment, stageColors, stageEnter } from "@partyround/tv-ui";
import type { PropName } from "@partyround/tv-ui";
import { StyleSheet } from "react-native";
import Animated from "react-native-reanimated";

import { ScreenFrame } from "../ui/screen-frame.tsx";

export type StatusTone = "game" | "warning" | "danger";

export interface StatusLook {
  readonly prop: PropName;
  readonly eyebrow: string;
  readonly title: string;
  readonly detail: string;
  readonly tone?: StatusTone;
  readonly busy?: boolean;
  readonly faded?: boolean;
}

const toneDots: Readonly<Record<StatusTone, string>> = {
  game: stageColors.coral,
  warning: stageColors.warning,
  danger: stageColors.danger,
};

/** A moment between rooms, composed around a prop: what is happening and what comes next. */
export function StatusStage({ look }: { readonly look: StatusLook }) {
  return (
    <Animated.View entering={stageEnter} style={styles.fill}>
      <PropMoment
        prop={look.prop}
        title={look.title}
        detail={look.detail}
        eyebrow={{ label: look.eyebrow, dot: toneDots[look.tone ?? "game"] }}
        busy={look.busy}
        faded={look.faded}
      />
    </Animated.View>
  );
}

export function StatusScreen({ look }: { readonly look: StatusLook }) {
  return (
    <ScreenFrame>
      <StatusStage look={look} />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
