/** How a list of tiles spreads over a grid of equal units: the units across, and each tile's span. */
export interface TileLayout {
  readonly units: number;
  readonly spans: ReadonlyArray<number>;
}

// Fewer columns than this leave nothing to share: the last two rows would be 2 and 1.
const MIN_SHARING_COLUMNS = 3;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;

/**
 * Lays `count` tiles out `columns` across. A last row of one tile beside an empty run reads as
 * a leftover, so when one tile would be left over, the last two rows share their tiles evenly
 * instead (7 tiles three across: 3 + 2 + 2, not 3 + 3 + 1). Every row still spans the full
 * width: the grid is cut into units that each row's tile count divides. Two across, the last
 * tile keeps its column.
 */
export function tileLayout(count: number, columns: number): TileLayout {
  const across = Math.max(1, columns);
  const leftover = count % across;
  // Two across, sharing would mean one tile across the whole row, twice the others: the last
  // tile keeps its column instead, as in any grid.
  if (across < MIN_SHARING_COLUMNS || count <= across || leftover !== 1) {
    return { units: across, spans: Array.from({ length: count }, () => 1) };
  }
  const tail = across + 1;
  const upper = Math.ceil(tail / 2);
  const lower = tail - upper;
  const units = lcm(lcm(across, upper), lower);
  const spans = Array.from({ length: count }, (_, index) => {
    const fromTail = index - (count - tail);
    if (fromTail < 0) return units / across;
    return fromTail < upper ? units / upper : units / lower;
  });
  return { units, spans };
}
