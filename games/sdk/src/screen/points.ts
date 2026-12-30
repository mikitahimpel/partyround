// A true minus sign, so a loss lines up with a gain in the same font.
const MINUS = "−";

/** Points moved this moment, as an award pill prints them: "+200", "−200" or "0". */
export const signedPoints = (points: number): string => {
  if (points > 0) return `+${points}`;
  if (points < 0) return `${MINUS}${Math.abs(points)}`;
  return "0";
};

/** A running score: "1200", "−300", with the same minus as a loss. */
export const totalPoints = (points: number): string =>
  points < 0 ? `${MINUS}${Math.abs(points)}` : String(points);
