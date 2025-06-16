<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { injectORPC } from "$lib/infra/api";
  import PlayerCard from "$lib/features/game/player-card.svelte";

  const players = createQuery(
    injectORPC().player.all.queryOptions({ initialData: [] }),
  );
</script>

<div class="game-container">
  <h1>Game Room</h1>
  <div class="players-list">
    {#if $players.isLoading}
      <p>Loading players...</p>
    {:else if $players.error}
      <p class="error">Error loading players: {$players.error.message}</p>
    {:else}
      {#each $players.data as player (player.name)}
        <PlayerCard {player} />
      {/each}
    {/if}
  </div>
</div>

<style>
  .game-container {
    max-width: 800px;
    margin: 0 auto;
    padding: 24px;
  }

  h1 {
    font-size: 2rem;
    margin-bottom: 24px;
    color: #333;
  }

  .players-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .error {
    color: #d32f2f;
    padding: 16px;
    background-color: #fbe9e7;
    border-radius: 8px;
  }
</style>
