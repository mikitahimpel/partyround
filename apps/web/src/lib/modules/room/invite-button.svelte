<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Copy, Share2, Check } from "@lucide/svelte";
  import { toast } from "svelte-sonner";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    roomCode: string;
  };
  let { roomCode }: Props = $props();

  let copied = $state(false);

  function getInviteUrl() {
    return `${window.location.origin}/join/${roomCode}`;
  }

  async function share() {
    const url = getInviteUrl();
    if (navigator.share) {
      try {
        await navigator.share({ title: m.room_invite_share_title(), url });
        return;
      } catch {
        // User cancelled or share failed, fall through to copy
      }
    }
    await copyLink();
  }

  async function copyLink() {
    await navigator.clipboard.writeText(getInviteUrl());
    copied = true;
    toast.success(m.room_invite_link_copied_toast());
    setTimeout(() => { copied = false; }, 2000);
  }

  const canShare = $derived(typeof navigator !== "undefined" && !!navigator.share);
</script>

<Button variant="outline" size="sm" onclick={share} class="invite-button">
  {#if copied}
    <Check class="w-4 h-4 mr-1.5" />
    {m.room_invite_copied()}
  {:else if canShare}
    <Share2 class="w-4 h-4 mr-1.5" />
    {m.room_invite_share()}
  {:else}
    <Copy class="w-4 h-4 mr-1.5" />
    {m.room_invite_copy_link()}
  {/if}
</Button>
