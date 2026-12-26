<script lang="ts">
  import { fromAtom, getAtomRegistry } from "@partyround/atom-svelte";
  import { roomAtom, switchedFor, type RoomKey } from "@partyround/client-session";
  import type { Room } from "@partyround/schema";

  type Props = { room: Room; roomKey: RoomKey };

  let { room, roomKey }: Props = $props();

  const registry = getAtomRegistry();
  const switched = $derived(fromAtom(switchedFor(room.mode)(roomKey), registry));
  const switchedTo = $derived(switched.current);

  // The host moved the table to the next game: reload the room so the page joins that game.
  $effect(() => {
    if (switchedTo !== null && switchedTo !== room.mode) registry.refresh(roomAtom(room.code));
  });
</script>
