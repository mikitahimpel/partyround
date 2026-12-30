import type { Attachment } from "svelte/attachments";
import { prefersReducedMotion } from "svelte/motion";

/**
 * A picture inside a card that leans toward the pointer, as if it stood a little in front of
 * the card. The target eases after the pointer on the default spring (a CSS transition, so each
 * move retargets it from where it is), and settles back when the pointer leaves.
 *
 * Only with a mouse or trackpad: a touch has no hover to follow. Off under Reduce Motion.
 */

// The furthest the picture leans, in pixels, when the pointer is at the card's edge.
const MAX_SHIFT_PX = 8;
const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const FOLLOW = "transform var(--duration-spring-default) var(--ease-spring-default)";

export type PointerParallax = {
  /** The element that leans, found inside the card. */
  readonly target: string;
};

export function pointerParallax(options: PointerParallax): Attachment<HTMLElement> {
  return (card) => {
    const target = card.querySelector<HTMLElement>(options.target);
    if (target === null || !window.matchMedia(FINE_POINTER).matches) {
      return;
    }

    const lean = (event: PointerEvent) => {
      if (prefersReducedMotion.current) return;
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      target.style.transform = `translate(${x * 2 * MAX_SHIFT_PX}px, ${y * 2 * MAX_SHIFT_PX}px)`;
    };
    const settle = () => {
      target.style.transform = "";
    };

    target.style.transition = FOLLOW;
    card.addEventListener("pointermove", lean);
    card.addEventListener("pointerleave", settle);
    return () => {
      card.removeEventListener("pointermove", lean);
      card.removeEventListener("pointerleave", settle);
      target.style.transition = "";
      settle();
    };
  };
}
