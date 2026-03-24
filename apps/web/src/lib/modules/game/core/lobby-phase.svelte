<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import type { Player } from "@party-games/schema";
  import PlayerList from "./player-list.svelte";
  import { InviteButton } from "$lib/modules/room";

  type Props = {
    players: ReadonlyArray<Player>;
    currentUserId: string;
    isAdmin: boolean;
    isReady: boolean;
    allReady: boolean;
    roomCode: string;
    onReady: () => void;
    onStart: () => void;
  };

  let { players, currentUserId, isAdmin, isReady, allReady, roomCode, onReady, onStart }: Props = $props();
</script>

<div class="flex justify-between items-center">
  <h2 class="text-2xl font-bold text-white" aria-live="polite">Lobby ({players.length} players)</h2>
  <InviteButton {roomCode} />
</div>
<PlayerList {players} {currentUserId} />
<div class="flex gap-4">
  {#if !isReady}
    <Button onclick={onReady} class="flex-1" size="lg">Ready</Button>
  {/if}
  {#if isAdmin}
    <Button
      onclick={onStart}
      disabled={!allReady}
      class="flex-1"
      size="lg"
      aria-label={allReady ? "Start Game" : "Start Game (waiting for all players to be ready)"}
    >Start Game</Button>
  {/if}
</div>
