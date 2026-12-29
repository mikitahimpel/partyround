<script lang="ts">
  import { page } from "$app/state";
  import { GameModeId } from "@partyround/schema";
  import { RoomCreateScreen } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";

  // The form takes these once; editing it does not write back to the address.
  const initialName = page.url.searchParams.get("name") ?? undefined;
  const queriedMode = page.url.searchParams.get("mode");
  const initialMode = GameModeId.literals.find((mode) => mode === queriedMode);
</script>

<svelte:head>
  <title>{m.room_create_head_title()}</title>
  <meta name="description" content={m.room_create_head_description()} />
</svelte:head>

<RoomCreateScreen {initialName} {initialMode} />
