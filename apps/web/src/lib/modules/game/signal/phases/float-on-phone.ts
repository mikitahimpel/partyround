import type { Attachment } from "svelte/attachments";

const PHONE_QUERY = "(max-width: 639px)";

// On a phone the action bar is fixed to the bottom of the screen. The room page scrolls the
// window while an ancestor keeps `overflow: auto` (breaking sticky) and the phase entrance keeps
// a transform (trapping fixed), so the bar moves to <body> while it floats.
export const floatOnPhone: Attachment<HTMLElement> = (node) => {
  const marker = document.createComment("signal-actions");
  node.parentNode?.insertBefore(marker, node);
  const query = window.matchMedia(PHONE_QUERY);
  const place = () => {
    if (query.matches) {
      document.body.appendChild(node);
      return;
    }
    marker.parentNode?.insertBefore(node, marker.nextSibling);
  };
  place();
  query.addEventListener("change", place);
  return () => {
    query.removeEventListener("change", place);
    node.remove();
    marker.remove();
  };
};
