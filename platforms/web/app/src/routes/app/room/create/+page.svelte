<script lang="ts">
  import { page } from "$app/state";
  import { offeredGame } from "$lib/modules/game-catalog";
  import { RoomCreateScreen } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";

  // The form takes these once; editing it does not write back to the address.
  const initialName = page.url.searchParams.get("name") ?? undefined;
  const initialMode = offeredGame(page.url.searchParams.get("mode"));
</script>

<svelte:head>
  <title>{m.room_create_head_title()}</title>
  <meta name="description" content={m.room_create_head_description()} />
</svelte:head>

<RoomCreateScreen {initialName} {initialMode} />
