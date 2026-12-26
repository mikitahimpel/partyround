<script lang="ts">
  import { page } from "$app/state";
  import { Alert } from "@partyround/ui/alert";
  import { PairRoomPicker, validPairingCode } from "$lib/modules/display";
  import * as m from "$lib/paraglide/messages";

  const pairingCode = $derived(validPairingCode(page.url.searchParams.get("code") ?? ""));
</script>

<svelte:head>
  <title>{m.display_pair_title()}</title>
</svelte:head>

{#if pairingCode}
  <PairRoomPicker {pairingCode} />
{:else}
  <div class="pair-invalid"><Alert variant="error">{m.display_pair_invalid()}</Alert></div>
{/if}

<style>
  .pair-invalid {
    width: min(100% - 2rem, 32rem);
    margin: var(--space-10) auto;
  }
</style>
