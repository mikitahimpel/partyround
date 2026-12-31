import type { Attachment } from "svelte/attachments";

const LABEL_SELECTOR = ".answer-option__label";
/** Canvas text runs a touch narrower than laid-out text (letter-spacing, subpixel rounding). */
const MEASURE_SLACK_PX = 4;
const TILE_SELECTOR = ".answer-option";

const longestWordWidth = (label: HTMLElement, context: CanvasRenderingContext2D) => {
  // The `font` shorthand reads back empty when a longhand has no shorthand form, so build it.
  const style = getComputedStyle(label);
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const words = (label.textContent ?? "").split(/\s+/).filter(Boolean);
  return Math.max(0, ...words.map((word) => context.measureText(word).width));
};

/**
 * Whether every option's longest word fits on one line in a tile half the row wide: two by two
 * would otherwise break a word in the middle ("Satur/n"). The space a tile keeps around its
 * label (key badge, padding, gaps) is read from a tile as it is laid out now.
 */
const wordsFitTwoColumns = (row: HTMLElement, context: CanvasRenderingContext2D) => {
  const tile = row.querySelector<HTMLElement>(TILE_SELECTOR);
  const labels = [...row.querySelectorAll<HTMLElement>(LABEL_SELECTOR)];
  const firstLabel = labels[0];
  if (tile === null || firstLabel === undefined) return true;
  const tileChrome = tile.offsetWidth - firstLabel.clientWidth;
  const gap = Number.parseFloat(getComputedStyle(row).columnGap) || 0;
  const labelRoom = (row.clientWidth - gap) / 2 - tileChrome;
  return labels.every((label) => longestWordWidth(label, context) + MEASURE_SLACK_PX <= labelRoom);
};

/**
 * Lays a question's options out two by two while their words fit, one per line otherwise, and
 * checks again whenever the row's width changes.
 */
export const answerPairing =
  (onChange: (paired: boolean) => void): Attachment<HTMLElement> =>
  (row) => {
    const context = document.createElement("canvas").getContext("2d");
    if (context === null) return;
    const check = () => onChange(wordsFitTwoColumns(row, context));
    const observer = new ResizeObserver(check);
    observer.observe(row);
    check();
    // The first check may run on a fallback font; the real one is wider.
    void document.fonts.ready.then(check);
    return () => observer.disconnect();
  };
