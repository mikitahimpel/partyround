<script lang="ts">
  import { useLiveQuery } from "@tanstack/svelte-db";
  import { Button } from "$lib/ui/components/button";
  import * as Card from "$lib/ui/components/card";
  import { getGameContext } from "$lib/modules/game";

  const { playersCollection, gameStateCollection, userId, sendAction } = getGameContext();

  const players = useLiveQuery((q) => q.from({ players: playersCollection }));

  const gameState = useLiveQuery((q) => q.from({ game: gameStateCollection }));

  const currentPlayer = $derived(players.data.find((p) => p.userId === userId));
  const isAdmin = $derived(currentPlayer?.isAdmin ?? false);
  const allReady = $derived(
    players.data.length >= 2 && players.data.every((p) => p.status === "ready"),
  );

  function toggleReady() {
    sendAction("ready", {});
  }

  function startGame() {
    sendAction("start", {});
  }
</script>

<div class="space-y-6">
  <div class="flex justify-between items-center">
    <h2 class="text-2xl font-bold text-white">
      Lobby ({players.data.length} players)
    </h2>
    {#if isAdmin}
      <Button onclick={startGame} disabled={!allReady}>
        Start Game
      </Button>
    {/if}
  </div>

  <div class="grid gap-3 md:grid-cols-2">
    {#each players.data as player}
      <Card.Root
        class={player.userId === userId ? "border-blue-500" : ""}
      >
        <Card.Content class="p-4 flex justify-between items-center">
          <div>
            <span class="font-medium text-white">{player.userId}</span>
            {#if player.isAdmin}
              <span class="ml-2 text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded">
                Admin
              </span>
            {/if}
          </div>
          <span
            class="text-sm px-2 py-1 rounded"
            class:bg-green-500/20={player.status === "ready"}
            class:text-green-400={player.status === "ready"}
            class:bg-gray-500/20={player.status !== "ready"}
            class:text-gray-400={player.status !== "ready"}
          >
            {player.status}
          </span>
        </Card.Content>
      </Card.Root>
    {/each}
  </div>

  {#if currentPlayer && currentPlayer.status !== "ready"}
    <Button onclick={toggleReady} class="w-full" size="lg">
      Ready
    </Button>
  {/if}
</div>
