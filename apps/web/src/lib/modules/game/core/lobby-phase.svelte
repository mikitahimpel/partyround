<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import type { Player } from "@party-games/schema";
  import PlayerList from "./player-list.svelte";

  type Props = {
    players: ReadonlyArray<Player>;
    currentUserId: string;
    isAdmin: boolean;
    isReady: boolean;
    allReady: boolean;
    onReady: () => void;
    onStart: () => void;
  };

  let { players, currentUserId, isAdmin, isReady, allReady, onReady, onStart }: Props = $props();
</script>

<h2 class="text-2xl font-bold text-white" aria-live="polite">Lobby ({players.length} players)</h2>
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
