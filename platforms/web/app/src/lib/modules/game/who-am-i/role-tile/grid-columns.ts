/**
 * How many columns a grid of `count` tiles takes when at most `max` fit across, so the last row
 * is never a lone tile beside an empty run: the most columns that divide the count evenly, or,
 * when none do, the columns that leave the last row fullest.
 */
export function gridColumns(count: number, max: number): number {
  const widest = Math.max(1, Math.min(count, max));
  let best = widest;
  let bestFill = 0;
  for (let columns = widest; columns >= 2; columns -= 1) {
    const left = count % columns;
    if (left === 0) return columns;
    const fill = left / columns;
    if (fill > bestFill) {
      best = columns;
      bestFill = fill;
    }
  }
  return best;
}
