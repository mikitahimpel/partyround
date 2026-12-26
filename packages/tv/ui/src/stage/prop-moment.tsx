import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import type { PropName } from "@partyround/display-model";
import { Prop } from "../props/prop.tsx";
import { stageColors } from "@partyround/display-model";
import { Eyebrow } from "./eyebrow.tsx";
import { StageText } from "./stage-text.tsx";

// The prop fills the upper half of the frame, so a quiet moment never reads as a line on black.
const DEFAULT_PROP_BOX = { width: 720, height: 500 };
const DETAIL_WIDTH = 1100;

export interface PropMomentProps {
  readonly prop: PropName;
  readonly title: string;
  readonly detail?: string;
  readonly eyebrow?: { readonly label: string; readonly dot: string };
  readonly busy?: boolean;
  /** A prop that stands for something lost or not here yet is drawn faded. */
  readonly faded?: boolean;
  readonly propBox?: { readonly width: number; readonly height: number };
  /** Printed on the prop's face. */
  readonly face?: ReactNode;
}

/** A moment with nothing to read but a sentence, composed around one prop in the centre. */
export function PropMoment(props: PropMomentProps) {
  return (
    <View style={styles.center}>
      <Prop name={props.prop} box={props.propBox ?? DEFAULT_PROP_BOX} dimmed={props.faded}>
        {props.face}
      </Prop>
      <View style={styles.copy}>
        {props.eyebrow !== undefined && (
          <Eyebrow label={props.eyebrow.label} dot={props.eyebrow.dot} />
        )}
        <StageText role="headline" style={styles.centered}>
          {props.title}
        </StageText>
        {props.detail !== undefined && (
          <View style={styles.detail}>
            {props.busy === true && <ActivityIndicator color={stageColors.textMuted} />}
            <StageText role="lead" color={stageColors.textMuted} style={styles.centered}>
              {props.detail}
            </StageText>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 40 },
  copy: { alignItems: "center", gap: 20 },
  detail: { flexDirection: "row", alignItems: "center", gap: 20, maxWidth: DETAIL_WIDTH },
  centered: { textAlign: "center" },
});
