import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { encode } from "uqr";

import { tvRadius, tvSpace } from "../theme/index.ts";
import { qrRuns } from "./qr-runs.ts";

// Phones scan a TV across a room more reliably with stronger error correction.
const QR_ERROR_CORRECTION = "Q";
const QR_BORDER_MODULES = 0;
const QR_LIGHT = "#ffffff";
const QR_DARK = "#000000";

type QrCodeProps = {
  readonly value: string;
  readonly size: number;
};

export function QrCode({ value, size }: QrCodeProps) {
  const qr = useMemo(
    () => encode(value, { ecc: QR_ERROR_CORRECTION, border: QR_BORDER_MODULES }),
    [value],
  );
  // Whole-point modules keep rows from leaving hairline gaps between them.
  const module = Math.floor(size / qr.size);
  const side = module * qr.size;
  const runs = useMemo(() => qrRuns(qr.data), [qr]);

  return (
    <View style={styles.plate}>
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
    padding: tvSpace(4),
    borderRadius: tvRadius("xl"),
  },
});
