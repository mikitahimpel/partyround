<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { injectORPC } from "$lib/infra/api";
  import PlayerCard from "$lib/features/game/player-card.svelte";

  const players = createQuery(
    injectORPC().player.all.queryOptions({ initialData: [] }),
  );

  let gameSessionName = "Game Session Name";
  let currentTurn = {
    nickname: "Nickname",
    status: "Waiting",
    round: 2
  };
</script>

<div class="container mx-auto px-4 py-8">
  <div class="flex flex-col gap-8">
    <h1 class="text-4xl font-bold text-center text-foreground">{gameSessionName}</h1>
    <div class="grid grid-cols-3 gap-4 bg-muted/50 rounded-lg p-4">
      <div class="flex flex-col">
        <span class="text-sm text-muted-foreground">Turn</span>
        <span class="font-semibold">{currentTurn.nickname}</span>
      </div>
      <div class="flex flex-col">
        <span class="text-sm text-muted-foreground">Status</span>
        <span class="font-semibold">{currentTurn.status}</span>
      </div>
      <div class="flex flex-col">
        <span class="text-sm text-muted-foreground">Round</span>
        <span class="font-semibold">{currentTurn.round}</span>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 justify-items-center">
      {#if $players.isLoading}
        <div class="col-span-full text-center">
          <span class="text-muted-foreground">Loading players...</span>
        </div>
      {:else if $players.error}
        <div class="col-span-full text-center bg-destructive/10 text-destructive p-4 rounded-lg">
          Error loading players: {$players.error.message}
        </div>
      {:else}
        {#each $players.data as player (player.userId)}
          <PlayerCard {player} rolename="Rolename" />
        {/each}
      {/if}
    </div>
  </div>
</div>