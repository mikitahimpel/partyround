import type { ReactNode } from "react";
import { Image, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import {
  faceFrame,
  fitProp,
  type PropName,
  propShapes,
  type Size,
} from "@partyround/display-model";
import { propImages } from "./prop-images.ts";

type PropProps = {
  readonly name: PropName;
  /** The box the prop fits inside; it keeps its own proportions. */
  readonly box: Size;
  readonly dimmed?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  /** Printed on the prop's face, which must have one measured in `propShapes`. */
  readonly children?: ReactNode;
};

const DIMMED_OPACITY = 0.35;

function Face({ name, size, children }: { name: PropName; size: Size; children: ReactNode }) {
  const face = propShapes[name].face;
  if (face === null) {
    return null;
  }
  const frame = faceFrame(face, size);
  return (
    <View
      style={[
        styles.face,
        {
          left: frame.left,
          top: frame.top,
          width: frame.width,
          height: frame.height,
          transform: [{ rotate: `${frame.rotation}deg` }],
        },
      ]}
    >
      {children}
    </View>
  );
}

/** One of the website's 3D props, with optional text laid exactly on its face. */
export function Prop({ name, box, dimmed = false, style, children }: PropProps) {
  const size = fitProp(name, box);
  return (
    <View style={[size, dimmed && styles.dimmed, style]}>
      <Image source={propImages[name]} style={size} resizeMode="contain" />
      {children !== undefined && (
        <Face name={name} size={size}>
          {children}
        </Face>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { position: "absolute", alignItems: "center", justifyContent: "center" },
  dimmed: { opacity: DIMMED_OPACITY },
});
