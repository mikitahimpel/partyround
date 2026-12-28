// Wide enough that a name on the plate stays at the tvOS minimum type size.
const MAX_TOKEN_WIDTH = 230;
const MIN_TOKEN_WIDTH = 150;
export const TOKEN_GAP = 12;

/** Shares `rowWidth` between the tokens, within the sizes a name can still be read at. */
export const tokenWidthFor = (count: number, rowWidth: number): number => {
  const share = (rowWidth - TOKEN_GAP * Math.max(count - 1, 0)) / Math.max(count, 1);
  return Math.round(Math.min(Math.max(share, MIN_TOKEN_WIDTH), MAX_TOKEN_WIDTH));
};
