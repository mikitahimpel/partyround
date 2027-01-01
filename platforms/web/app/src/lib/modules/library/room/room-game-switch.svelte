<script lang="ts">
  import { fromAtom, getAtomRegistry } from "@partyround/atom-svelte";
  import { gameSwitchAtom, type RoomKey } from "@partyround/client-session";

  type Props = { roomKey: RoomKey };

  let { roomKey }: Props = $props();

  const registry = getAtomRegistry();
  const reloads = $derived(fromAtom(gameSwitchAtom(roomKey), registry));

  // The host moved the table to another game: the room reloads in place and its new mode opens
  // that game's socket; the page itself never reloads.
  $effect(() => {
    for (const atom of reloads.current) registry.refresh(atom);
  });
</script>
