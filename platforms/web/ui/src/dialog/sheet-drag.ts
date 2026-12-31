import type { Attachment } from "svelte/attachments";

/** A released drag this far down, as a share of the sheet's height, closes it. */
const DISMISS_SHARE = 0.3;
/** A flick at least this fast downwards (px per ms) closes the sheet whatever the distance. */
const DISMISS_VELOCITY = 0.5;
/** Dragging up past the resting place moves the sheet this much of the finger's travel. */
const OVERDRAG_RESISTANCE = 0.2;

interface Drag {
  readonly pointerId: number;
  readonly startY: number;
  readonly startTime: number;
  offset: number;
}

const offsetFor = (travel: number) => (travel > 0 ? travel : travel * OVERDRAG_RESISTANCE);

const shouldDismiss = (drag: Drag, height: number, now: number) => {
  const elapsed = Math.max(now - drag.startTime, 1);
  const velocity = drag.offset / elapsed;
  return drag.offset > height * DISMISS_SHARE || velocity > DISMISS_VELOCITY;
};

/**
 * Drag-to-dismiss for a bottom sheet, attached to its grabber: the sheet follows the finger
 * down (and resists going up), then either closes or springs back when released.
 */
export const sheetDrag =
  (sheet: () => HTMLElement | null, dismiss: () => void): Attachment<HTMLElement> =>
  (handle) => {
    let drag: Drag | null = null;

    const move = (event: PointerEvent) => {
      const target = sheet();
      if (drag === null || target === null || event.pointerId !== drag.pointerId) return;
      drag.offset = offsetFor(event.clientY - drag.startY);
      target.style.transform = `translateY(${drag.offset}px)`;
    };

    const release = (event: PointerEvent) => {
      const target = sheet();
      if (drag === null || target === null || event.pointerId !== drag.pointerId) return;
      const finished = drag;
      drag = null;
      target.removeAttribute("data-dragging");
      if (shouldDismiss(finished, target.offsetHeight, event.timeStamp)) {
        dismiss();
        return;
      }
      target.style.transform = "";
    };

    const press = (event: PointerEvent) => {
      const target = sheet();
      if (drag !== null || target === null) return;
      drag = {
        pointerId: event.pointerId,
        startY: event.clientY,
        startTime: event.timeStamp,
        offset: 0,
      };
      handle.setPointerCapture(event.pointerId);
      target.setAttribute("data-dragging", "");
    };

    handle.addEventListener("pointerdown", press);
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", release);
    handle.addEventListener("pointercancel", release);
    return () => {
      handle.removeEventListener("pointerdown", press);
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", release);
      handle.removeEventListener("pointercancel", release);
    };
  };
