/**
 * How a set of text answers fits the stage: one size for every answer, the largest at which the
 * longest word of any of them fits its card whole, and as many columns as keep that size large.
 * A word is never broken: iOS and browsers break a word wider than its line in the middle, so
 * the size is chosen for the longest word, and lines break only between words.
 */

// The system font's bold glyphs run a little over 0.6 em on average, Cyrillic a little wider;
// this errs wide so a word judged to fit does.
const BOLD_GLYPH_EM = 0.64;
// Four across only while the answers stay at least this big; smaller, two columns read better.
export const CHOICE_ACROSS_MIN_SIZE = 40;
// Below this an answer is no longer read from the sofa (the primary text minimum).
export const CHOICE_MIN_SIZE = 36;

export interface ChoiceFitInput {
  readonly labels: ReadonlyArray<string>;
  /** The width the answers share, between the stage's sides. */
  readonly width: number;
  readonly gap: number;
  /** A card's padding on each side. */
  readonly padding: number;
  /** The answers' design size, the largest they are drawn at. */
  readonly size: number;
}

export interface ChoiceFit {
  readonly columns: number;
  /** One size for every answer. */
  readonly fontSize: number;
}

const longestWord = (labels: ReadonlyArray<string>): number =>
  Math.max(1, ...labels.flatMap((label) => label.split(/[\s\-–—/]+/u).map((word) => word.length)));

const textWidthOf = (input: ChoiceFitInput, columns: number): number =>
  (input.width - input.gap * (columns - 1)) / columns - input.padding * 2;

// Four answers stand side by side, five or six in rows of three; both fall back to two columns.
const columnsFor = (count: number): number => (count > 4 ? 3 : Math.max(count, 1));

export const fitChoices = (input: ChoiceFitInput): ChoiceFit => {
  const letters = longestWord(input.labels);
  const largestIn = (columns: number) =>
    Math.min(input.size, Math.floor(textWidthOf(input, columns) / (letters * BOLD_GLYPH_EM)));
  const across = columnsFor(input.labels.length);
  const acrossSize = largestIn(across);
  if (across <= 2 || acrossSize >= CHOICE_ACROSS_MIN_SIZE) {
    return { columns: across, fontSize: Math.max(CHOICE_MIN_SIZE, acrossSize) };
  }
  return { columns: 2, fontSize: Math.max(CHOICE_MIN_SIZE, largestIn(2)) };
};

// A question reads from the sofa down to this; it shrinks to fit its box, as far as this.
export const TITLE_MIN_SIZE = 48;
// A line of the heavy title face runs about 0.58 em a letter; this errs wide, since a line
// estimated to fit by a point came out a word too long on the TV.
const PROSE_GLYPH_EM = 0.62;
const SPACE_EM = 0.3;

export interface TitleFitInput {
  readonly text: string;
  /** The width the title has, measured. */
  readonly width: number;
  readonly lines: number;
  /** The title's design size, the largest it is drawn at. */
  readonly size: number;
}

// The lines a text takes when its words wrap at this size: words fill a line in turn, and a
// word that does not fit starts the next one, as the browser and iOS break it.
const linesAt = (words: ReadonlyArray<string>, width: number, size: number): number => {
  const space = SPACE_EM * size;
  let lines = 1;
  let used = 0;
  for (const word of words) {
    const wordWidth = word.length * PROSE_GLYPH_EM * size;
    const needed = used === 0 ? wordWidth : used + space + wordWidth;
    if (needed <= width) {
      used = needed;
    } else {
      lines += 1;
      used = wordWidth;
    }
  }
  return lines;
};

// A question too long for its lines even at the minimum takes a line or two more rather than
// end in an ellipsis: the whole question always shows.
const TITLE_EXTRA_LINES = 2;

export interface TitleFit {
  readonly fontSize: number;
  readonly lines: number;
}

/**
 * How a title is drawn: its design size when it fits its lines, else the largest size that
 * does, down to the minimum; at the minimum it takes the lines it needs, up to two more. Its
 * longest word fits a line whole, as the answers' do.
 */
export const fitTitle = ({ text, width, lines, size }: TitleFitInput): TitleFit => {
  if (width <= 0) return { fontSize: size, lines };
  const words = text.split(/\s+/u).filter((word) => word !== "");
  const letters = longestWord([text]);
  const fits = (candidate: number) =>
    letters * BOLD_GLYPH_EM * candidate <= width && linesAt(words, width, candidate) <= lines;
  for (let candidate = size; candidate > TITLE_MIN_SIZE; candidate -= 2) {
    if (fits(candidate)) return { fontSize: candidate, lines };
  }
  const needed = linesAt(words, width, TITLE_MIN_SIZE);
  return {
    fontSize: TITLE_MIN_SIZE,
    lines: Math.min(Math.max(lines, needed), lines + TITLE_EXTRA_LINES),
  };
};
