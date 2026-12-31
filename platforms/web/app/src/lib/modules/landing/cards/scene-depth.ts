import type { Attachment } from "svelte/attachments";
import { prefersReducedMotion } from "svelte/motion";

/**
 * A scene card that stands in depth under a mouse or trackpad: the card tilts a little toward
 * the pointer, and its layers shift by their depth, nearer ones further. The pointer reaches CSS
 * as `--scene-pointer-x` and `--scene-pointer-y`, from -1 at one edge to 1 at the other; each
 * layer's style turns them into its own shift, and transitions ease every move.
 *
 * A touch has no hover to follow, so a phone keeps only the scroll parallax, which is CSS alone.
 * Off under Reduce Motion.
 */

// The furthest the card turns, in degrees, with the pointer in a corner: enough to read as a
// tilt, little enough that the picture never looks skewed.
const MAX_TILT_DEG = 2.5;
const FINE_POINTER = "(hover: hover) and (pointer: fine)";

export const sceneDepth: Attachment<HTMLElement> = (card) => {
  if (!window.matchMedia(FINE_POINTER).matches) {
    return;
  }

  const follow = (event: PointerEvent) => {
    if (prefersReducedMotion.current) return;
    const box = card.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 2 - 1;
    const y = ((event.clientY - box.top) / box.height) * 2 - 1;
    card.style.setProperty("--scene-pointer-x", x.toFixed(3));
    card.style.setProperty("--scene-pointer-y", y.toFixed(3));
    // The card turns about the axis across the pointer's direction, so the side the pointer is
    // on comes forward.
    const tilt = Math.min(Math.hypot(x, y), 1) * MAX_TILT_DEG;
    card.style.rotate = `${(-y).toFixed(3)} ${x.toFixed(3)} 0 ${tilt.toFixed(2)}deg`;
  };
  const settle = () => {
    card.style.removeProperty("--scene-pointer-x");
    card.style.removeProperty("--scene-pointer-y");
    card.style.rotate = "";
  };

  card.addEventListener("pointermove", follow);
  card.addEventListener("pointerleave", settle);
  return () => {
    card.removeEventListener("pointermove", follow);
    card.removeEventListener("pointerleave", settle);
    settle();
  };
};
