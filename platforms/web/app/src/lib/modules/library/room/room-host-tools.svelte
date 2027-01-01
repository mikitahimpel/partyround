<script lang="ts">
  import type { RoomKey } from "@partyround/client-session";
  import type { Room } from "@partyround/schema";
  import RoomHostBar from "./room-host-bar.svelte";

  type Props = { room: Room; roomKey: RoomKey; isHost: boolean };

  let { room, roomKey, isHost }: Props = $props();
</script>

<!-- The host's controls above the game (End game, Resume, a night's next game), with no card of
     their own: during a game the game has the stage, and a room's coming games are named in its
     lobby, not over the game. -->
{#if isHost}
  <div class="host-tools__solo">
    <!-- Keyed by game: a night's switch brings another game's session and controls. -->
    {#key `${room.mode}:${roomKey.roomCode}`}
      <RoomHostBar {room} {roomKey} />
    {/key}
  </div>
{/if}

<style>
  .host-tools__solo:has(> :global(*)) {
    margin-bottom: var(--space-4);
  }
</style>
