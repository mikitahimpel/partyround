import { View } from "react-native";

type SeatDiscProps = {
  readonly color: string;
  readonly size: number;
};

/** Players have no pictures; the seat colour disc is their permanent mark. */
export function SeatDisc({ color, size }: SeatDiscProps) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
  );
}
