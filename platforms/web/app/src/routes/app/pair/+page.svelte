<script lang="ts">
  import { page } from "$app/state";
  import { Alert } from "@partyround/ui/alert";
  import { AppPage } from "$lib/components/layout";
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
  <AppPage><Alert variant="error">{m.display_pair_invalid()}</Alert></AppPage>
{/if}
