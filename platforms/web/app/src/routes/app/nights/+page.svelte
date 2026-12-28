<script lang="ts">
  import { fromAtom, getAtomRegistry } from "@partyround/atom-svelte";
  import { nightsAtom } from "@partyround/client-session";
  import { NightsView } from "$lib/modules/library";
  import * as m from "$lib/paraglide/messages";

  const registry = getAtomRegistry();
  const nights = fromAtom(nightsAtom, registry);
</script>

<svelte:head>
  <title>{m.nights_head_title()}</title>
</svelte:head>

<NightsView nights={nights.current} onRetry={() => registry.refresh(nightsAtom)} />
