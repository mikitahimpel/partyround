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
    <Check class="invite-button__icon" />
    {m.room_invite_copied()}
  {:else if canShare}
    <Share2 class="invite-button__icon" />
    {m.room_invite_share()}
  {:else}
    <Copy class="invite-button__icon" />
    {m.room_invite_copy_link()}
  {/if}
</Button>

<style>
  :global(.invite-button__icon) {
    width: var(--space-4);
    height: var(--space-4);
    margin-right: var(--space-1_5);
  }

  :global(.invite-button) {
    transition:
      border-color 180ms ease,
      box-shadow 180ms ease,
      transform 180ms ease,
      background-color 180ms ease;
  }

  :global(.invite-button:hover) {
    transform: translateY(-1px);
  }

  :global(.invite-button:active) {
    transform: translateY(0);
  }

  @media (max-width: 640px) {
    :global(.lobby-phase__invite .invite-button) {
      flex: 1;
      justify-content: center;
    }
  }
</style>
