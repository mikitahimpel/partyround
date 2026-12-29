import { toast } from "@partyround/ui/toast";
import * as m from "$lib/paraglide/messages";

/** The link a guest opens to join: this site's join page with the code filled in. */
export const inviteUrl = (roomCode: string) => `${window.location.origin}/join/${roomCode}`;

// A desktop browser may offer a share sheet too, but a host at a desk expects the link copied.
const TOUCH_SCREEN = "(pointer: coarse)";

/** Phones offer the system share sheet; a desktop copies the link instead. */
export const canShareInvite = () =>
  typeof navigator !== "undefined" &&
  "share" in navigator &&
  window.matchMedia(TOUCH_SCREEN).matches;

export const copyInvite = async (roomCode: string) => {
  await navigator.clipboard.writeText(inviteUrl(roomCode));
  toast.success(m.room_invite_link_copied_toast());
};

// A cancelled share sheet rejects; the host meant to share, so the link is copied instead.
export const shareInvite = async (roomCode: string) => {
  try {
    await navigator.share({ title: m.room_invite_share_title(), url: inviteUrl(roomCode) });
    return "shared" as const;
  } catch {
    await copyInvite(roomCode);
    return "copied" as const;
  }
};
