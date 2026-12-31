<script lang="ts">
  import { page } from "$app/state";
  import { PairCodeEntry, PairRoomPicker, validPairingCode } from "$lib/modules/display";
  import * as m from "$lib/paraglide/messages";

  const given = $derived(page.url.searchParams.get("code") ?? "");
  const pairingCode = $derived(validPairingCode(given));
</script>

<svelte:head>
  <title>{m.display_pair_title()}</title>
</svelte:head>

{#if pairingCode}
  <PairRoomPicker {pairingCode} />
{:else}
  <PairCodeEntry {given} />
{/if}
