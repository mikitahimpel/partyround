export type Direction = "left" | "right" | "up" | "down";

// A target straight ahead beats one off to the side by this much per pixel of drift, the way
// the tvOS focus engine prefers the button in line with the one you leave.
const SIDEWAYS_WEIGHT = 3;

interface Point {
  readonly x: number;
  readonly y: number;
}

const centerOf = (element: Element): Point => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

/** How far ahead and how far aside `to` lies from `from`, going `direction`. */
const offsetOf = (from: Point, to: Point, direction: Direction) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (direction === "left") return { ahead: -dx, aside: Math.abs(dy) };
  if (direction === "right") return { ahead: dx, aside: Math.abs(dy) };
  if (direction === "up") return { ahead: -dy, aside: Math.abs(dx) };
  return { ahead: dy, aside: Math.abs(dx) };
};

const scoreOf = (offset: { readonly ahead: number; readonly aside: number }) =>
  offset.ahead + offset.aside * SIDEWAYS_WEIGHT;

/**
 * Moves focus to the nearest remote target (`[data-remote]`) in a direction: the arrows of a
 * keyboard or a TV browser's remote walk the host's bar and the board's cells alike.
 */
export const moveFocus = (direction: Direction) => {
  const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-remote]"));
  const current = document.activeElement;
  if (!(current instanceof HTMLElement) || !targets.includes(current)) {
    targets[0]?.focus();
    return;
  }
  const from = centerOf(current);
  const ahead = targets
    .filter((target) => target !== current)
    .map((target) => ({ target, offset: offsetOf(from, centerOf(target), direction) }))
    .filter(({ offset }) => offset.ahead > 0)
    .sort((left, right) => scoreOf(left.offset) - scoreOf(right.offset));
  ahead[0]?.target.focus();
};
