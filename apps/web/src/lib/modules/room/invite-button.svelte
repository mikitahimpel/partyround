<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Copy, Share2, Check } from "@lucide/svelte";
  import { useInvite } from "./use-invite.svelte";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    roomCode: string;
  };
  let { roomCode }: Props = $props();

  const invite = useInvite(() => roomCode);
</script>

<Button variant="outline" size="sm" onclick={invite.share} class="invite-button">
  {#if invite.copied}
    <Check class="invite-button__icon" />
    {m.room_invite_copied()}
  {:else if invite.canShare()}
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
    transition: all 200ms;
  }

  :global(.invite-button:hover) {
    transform: translateY(-2px);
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
