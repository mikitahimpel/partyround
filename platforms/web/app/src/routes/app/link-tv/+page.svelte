<script lang="ts">
  import { page } from "$app/state";
  import { LinkTvPanel, normalizePairingCode } from "$lib/modules/display";
  import * as m from "$lib/paraglide/messages";

  // The TV's QR code carries the code; typed by hand at partyround.day/tv, it is empty.
  const initialCode = $derived(normalizePairingCode(page.url.searchParams.get("code") ?? ""));
</script>

<svelte:head>
  <title>{m.display_link_title()}</title>
</svelte:head>

<LinkTvPanel {initialCode} />
