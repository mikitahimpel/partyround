import type { Attachment } from "svelte/attachments";
import { prefersReducedMotion } from "svelte/motion";
import { springDuration, staggerDelay } from "./springs.ts";

/**
 * A block that arrives as it scrolls into view, once: its items rise a little and fade in, one
 * after another. Items are the descendants marked `data-reveal`, or the block itself.
 *
 * The page is rendered on the server with everything visible, and only what starts below the
 * fold is hidden once the script runs, so nothing on the first screen waits for JavaScript and
 * nothing the reader has seen disappears. Only `opacity` and `transform` change, so the layout
 * never shifts. With Reduce Motion on, the items only fade.
 */

// How far an item rises: enough to read as arriving, too little to read as travelling.
const REVEAL_OFFSET = "translateY(var(--space-4))";
// The block counts as in view once its top clears the bottom tenth of the screen, so the reader
// sees the motion instead of its end.
const VIEW_MARGIN = "0px 0px -10% 0px";
const ITEM_SELECTOR = "[data-reveal]";

const itemsOf = (block: HTMLElement): ReadonlyArray<HTMLElement> => {
  const marked = Array.from(block.querySelectorAll<HTMLElement>(ITEM_SELECTOR));
  return marked.length > 0 ? marked : [block];
};

const startsInView = (block: HTMLElement): boolean =>
  block.getBoundingClientRect().top < window.innerHeight;

const hide = (item: HTMLElement, index: number, offset: string) => {
  const delay = staggerDelay(index);
  item.style.opacity = "0";
  item.style.transform = offset;
  item.style.transition = [
    `opacity var(--duration-enter) var(--ease-out) ${delay}ms`,
    `transform var(--duration-spring-default) var(--ease-spring-default) ${delay}ms`,
  ].join(", ");
};

// The inline transition would override the item's own (a card's hover and press), so it goes
// once the arrival is over.
const show = (item: HTMLElement, index: number) => {
  item.style.opacity = "";
  item.style.transform = "";
  const settledMs = staggerDelay(index) + springDuration("default");
  window.setTimeout(() => {
    item.style.transition = "";
  }, settledMs);
};

export function reveal(): Attachment<HTMLElement> {
  return (block) => {
    if (typeof IntersectionObserver === "undefined" || startsInView(block)) {
      return;
    }
    const items = itemsOf(block);
    const offset = prefersReducedMotion.current ? "none" : REVEAL_OFFSET;
    items.forEach((item, index) => hide(item, index, offset));

    const observer = new IntersectionObserver(
      (entries) => {
        const arrived = entries.some((entry) => entry.isIntersecting);
        if (!arrived) return;
        observer.disconnect();
        items.forEach(show);
      },
      { rootMargin: VIEW_MARGIN },
    );
    observer.observe(block);
    return () => observer.disconnect();
  };
}
