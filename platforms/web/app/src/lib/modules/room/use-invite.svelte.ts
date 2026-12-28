import { toast } from "@partyround/ui/toast";
import * as m from "$lib/paraglide/messages";

export type UseInvite = {
  inviteUrl: () => string;
  copy: () => Promise<void>;
  share: () => Promise<void>;
  canShare: () => boolean;
  readonly copied: boolean;
};

export function useInvite(roomCode: () => string): UseInvite {
  let copied = $state(false);
  let resetTimer: ReturnType<typeof setTimeout> | null = null;

  function inviteUrl() {
    return `${window.location.origin}/join/${roomCode()}`;
  }

  function markCopied() {
    copied = true;
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      copied = false;
      resetTimer = null;
    }, 2000);
  }

  async function copy() {
    await navigator.clipboard.writeText(inviteUrl());
    toast.success(m.room_invite_link_copied_toast());
    markCopied();
  }

  async function share() {
    const url = inviteUrl();
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: m.room_invite_share_title(), url });
        return;
      } catch {
        // Fall through to clipboard fallback on cancel/reject.
      }
    }
    await copy();
  }

  function canShare() {
    return typeof navigator !== "undefined" && !!navigator.share;
  }

  return {
    inviteUrl,
    copy,
    share,
    canShare,
    get copied() {
      return copied;
    },
  };
}
