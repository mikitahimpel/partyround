<script lang="ts">
  import { fromAtom, getAtomRegistry } from "@partyround/atom-svelte";
  import { roomsAtom } from "@partyround/client-session";
  import { DashboardView } from "$lib/modules/dashboard";
  import * as m from "$lib/paraglide/messages";

  const registry = getAtomRegistry();
  const rooms = fromAtom(roomsAtom, registry);
</script>

<svelte:head>
  <title>{m.dashboard_head_title()}</title>
</svelte:head>

<DashboardView rooms={rooms.current} onRetry={() => registry.refresh(roomsAtom)} />
