import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { encode } from "uqr";

import { qrRuns } from "@partyround/display-model";

// Phones scan a TV across a room more reliably with stronger error correction.
const QR_ERROR_CORRECTION = "Q";
const QR_BORDER_MODULES = 0;
// The standard quiet zone: four modules of white on every side, so a phone finds the code's
// edges from the sofa. The white plate is that zone.
const QUIET_ZONE_MODULES = 4;
const QR_LIGHT = "#ffffff";
const QR_DARK = "#151311";
// Rounded well inside the quiet zone, so the corners never touch a module.
const PLATE_RADIUS = 24;

type QrCodeProps = {
  readonly value: string;
  /** The whole white plate, quiet zone included. */
  readonly size: number;
};

export function QrCode({ value, size }: QrCodeProps) {
  const qr = useMemo(
    () => encode(value, { ecc: QR_ERROR_CORRECTION, border: QR_BORDER_MODULES }),
    [value],
  );
  // Whole-point modules keep rows from leaving hairline gaps between them.
  const module = Math.floor(size / (qr.size + QUIET_ZONE_MODULES * 2));
  const side = module * qr.size;
  const quietZone = module * QUIET_ZONE_MODULES;
  const runs = useMemo(() => qrRuns(qr.data), [qr]);

  return (
    <View style={[styles.plate, { padding: quietZone }]}>
      <View style={{ width: side, height: side }}>
        {runs.map((run) => (
          <View
            key={`${run.row}:${run.start}`}
            style={{
              position: "absolute",
              backgroundColor: QR_DARK,
              top: run.row * module,
              left: run.start * module,
              width: run.length * module,
              height: module,
            }}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plate: {
    alignSelf: "flex-start",
    backgroundColor: QR_LIGHT,
    borderRadius: PLATE_RADIUS,
  },
});
