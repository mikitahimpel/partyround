<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { fromAtom, getAtomRegistry } from "@partyround/atom-svelte";
  import { packsAtom } from "@partyround/client-session";
  import type { GameModeId } from "@partyround/schema";
  import { offeredGame } from "$lib/modules/game-catalog";
  import { LibraryView } from "$lib/modules/library";
  import * as m from "$lib/paraglide/messages";

  const registry = getAtomRegistry();
  const filter = $derived(offeredGame(page.url.searchParams.get("game")));
  const packs = $derived(fromAtom(packsAtom(filter), registry));

  function chooseFilter(gameId: GameModeId | undefined) {
    goto(gameId ? `?game=${gameId}` : "?", { replaceState: true });
  }
</script>

<svelte:head>
  <title>{m.library_head_title()}</title>
</svelte:head>

<LibraryView
  packs={packs.current}
  {filter}
  onFilter={chooseFilter}
  onRetry={() => registry.refresh(packsAtom(filter))}
/>
