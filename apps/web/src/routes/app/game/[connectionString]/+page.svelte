<script lang="ts">
  import { page } from "$app/state";
  import { createMutation, createQuery } from "@tanstack/svelte-query";
  import {
    injectGameServiceQueryClient,
    injectCommonServiceQueryClient,
  } from "$lib/infra/api";
  import PlayerCard from "$lib/features/game/player-card.svelte";
  import { Button } from "$lib/ui/components/button";
  import { authClient } from "$lib/infra/auth";
  import { capitalize } from "$lib/common/string-utils";
  import { goto } from "$app/navigation";
  import PlayerCardPreparationContent from "$lib/features/game/player-card-preparation-content.svelte";
  import PlayerCardPlayingContent from "$lib/features/game/player-card-playing-content.svelte";

  const session = authClient.useSession();
  const gameSession = createQuery(
    injectCommonServiceQueryClient().gameSession.byConnectionString.queryOptions(
      {
        input: {
          connectionString: page.params.connectionString,
        },
      },
    ),
  );
  const gameSessionPlayers = $derived.by(() =>
    createQuery(
      injectGameServiceQueryClient().player.all.queryOptions({
        initialData: [],
      }),
    ),
  );
  const users = $derived.by(() =>
    createQuery(
      injectCommonServiceQueryClient().user.all.queryOptions({
        enabled: $gameSessionPlayers.data.length > 0,
        input: { ids: $gameSessionPlayers.data.map((player) => player.userId) },
        initialData: [],
      }),
    ),
  );
  const game = createQuery(
    injectGameServiceQueryClient().game.value.queryOptions(),
  );
  const roles = $derived.by(() =>
    createQuery(
      injectGameServiceQueryClient().role.allByRound.queryOptions({
        enabled: $game.data?.activeRound !== null,
        input: { round: $game.data?.activeRound ?? 0 },
        initialData: [],
      }),
    ),
  );
  const players = $derived({
    isLoading: $gameSessionPlayers.isLoading || $users.isLoading,
    isError: $gameSessionPlayers.isError || $users.isError,
    data: $gameSessionPlayers.data.map((player) => ({
      ...player,
      name:
        $users.data.find((user) => user.id === player.userId)?.name ??
        "Unknown",
      role:
        $roles.data.find((role) => role.createdTo === player.userId)?.name ??
        null,
    })),
    error: $gameSessionPlayers.error || $users.error,
  });
  const updatePlayerStatusMutation = createMutation(
    injectGameServiceQueryClient().player.changeStatus.mutationOptions(),
  );
  const startGameMutation = createMutation(
    injectGameServiceQueryClient().game.start.mutationOptions(),
  );
  const currentPlayer = $derived.by(() =>
    $gameSessionPlayers.data.find(
      (player) => player.userId === $session.data?.user.id,
    ),
  );
  const currentPlayerStatus = $derived.by(() => {
    if (!currentPlayer) {
      return "not ready";
    }
    if (currentPlayer.status === "disconnected") {
      return "not ready";
    }
    return currentPlayer.status;
  });
  const updatePlayerStatus = () => {
    $updatePlayerStatusMutation.mutate({
      status: currentPlayerStatus === "ready" ? "not ready" : "ready",
    });
  };
  game.subscribe(({ error }) => {
    if (error) {
      goto("/app");
    }
  });
  const isAllPlayersReady = $derived.by(() =>
    $gameSessionPlayers.data.every((player) => player.status === "ready"),
  );
  const isMoreThanOnePlayer = $derived.by(
    () => $gameSessionPlayers.data.length > 1,
  );
  const isStartGameAvailable = $derived.by(
    () =>
      !$startGameMutation.isPending && isAllPlayersReady && isMoreThanOnePlayer,
  );
  const activeRole = $derived.by(() =>
    $roles.data.find(
      (role) => role.position === $game.data?.activeRolePosition,
    ),
  );
  const activeRoleUser = $derived.by(() =>
    $users.data.find((user) => user.id === activeRole?.createdTo),
  );
  
  // Check if all roles have names (planning phase complete)
  const allRolesHaveNames = $derived.by(() =>
    $roles.data.length > 0 && $roles.data.every((role) => role.name)
  );
  
  // Check if it's the current user's turn to guess
  const isMyTurnToGuess = $derived.by(() =>
    activeRole?.createdTo === $session.data?.user.id
  );
  
  $effect(() => {
    if (!$roles.isFetched || $session.isPending) {
      return;
    }
    const roleForMySpecification = $roles.data.find(
      (role) => role.createdBy === $session.data?.user.id,
    );
    if (!roleForMySpecification) {
      throw new Error("Role for my specification not found");
    }
    if (!roleForMySpecification?.name) {
      goto(`/app/game/${page.params.connectionString}/create-role`);
    }
  });
  
  // Handle game flow transitions
  $effect(() => {
    if (!$game.isFetched || !$roles.isFetched || $session.isPending) {
      return;
    }
    
    // If game is playing and it's my turn to guess, go to guessing page
    if ($game.data?.status === "playing" && isMyTurnToGuess) {
      goto(`/app/game/${page.params.connectionString}/guess-role`);
    }
  });
</script>

<div class="container mx-auto px-4 py-8 font-clash max-w-md">
  <div class="flex flex-col gap-8 items-center">
    <h1
      class="text-5xl font-bold text-center text-white title-shadow truncate max-w-[80%]"
    >
      {$gameSession.data?.name}
    </h1>
    {#if $game.data?.status !== "waiting"}
      <div
        class="grid bg-white grid-cols-3 gap-4 rounded-2xl p-4 border-2 border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] w-full"
      >
        <div class="flex flex-col items-center">
          <span class="text-lg font-bold">Turn</span>
          <span class="text-lg font-semibold truncate max-w-full"
            >{activeRoleUser?.name ? activeRoleUser?.name : "Loading..."}</span
          >
        </div>
        <div class="flex flex-col items-center">
          <span class="text-lg font-bold">Status</span>
          <span class="text-lg font-semibold"
            >{$game.data?.status
              ? capitalize($game.data?.status)
              : "Loading..."}</span
          >
        </div>
        <div class="flex flex-col items-center">
          <span class="text-lg font-bold">Round</span>
          <span class="text-lg font-semibold"
            >{$game.data?.activeRound
              ? $game.data?.activeRound
              : "Loading..."}</span
          >
        </div>
      </div>
      
      {#if $game.data?.status === "planning" && allRolesHaveNames && currentPlayer?.isAdmin}
        <div class="w-full">
          <p class="text-white text-lg text-center">
            All roles have been created! The game will start automatically.
          </p>
        </div>
      {/if}
      
      {#if $game.data?.status === "playing" && !isMyTurnToGuess}
        <div class="w-full text-center">
          <p class="text-white text-lg">
            Waiting for {activeRoleUser?.name ?? "someone"} to guess their role...
          </p>
        </div>
      {/if}
      
      {#if $game.data?.status === "finished"}
        <div class="w-full text-center">
          <div class="bg-green-100 border border-green-400 text-green-700 p-4 rounded-lg">
            <h2 class="text-2xl font-bold mb-2">Round Complete!</h2>
            <p class="text-lg">All players have guessed their roles.</p>
          </div>
        </div>
      {/if}
    {:else}
      <div class="flex gap-4 w-full">
        <Button
          disabled={$updatePlayerStatusMutation.isPending}
          onclick={updatePlayerStatus}
          variant="secondary"
          class="flex-1"
          >{currentPlayerStatus === "ready" ? "Not ready" : "Ready"}</Button
        >
        {#if currentPlayer?.isAdmin}
          <Button
            disabled={!isStartGameAvailable}
            onclick={() => $startGameMutation.mutate({})}
            variant="secondary"
            class="flex-1">Start</Button
          >
        {/if}
      </div>
    {/if}

    <div class="grid grid-cols-2 gap-4 justify-items-center w-full">
      {#if players.isLoading}
        <div class="col-span-full text-center">
          <span class="text-white">Loading players...</span>
        </div>
      {:else if players.error}
        <div
          class="col-span-full text-center bg-destructive/10 text-destructive p-4 rounded-lg"
        >
          Error loading players: {players.error.message}
        </div>
      {:else}
        {#each players.data as player (player.userId)}
          <PlayerCard name={player.name} status={player.status}>
            {#if $game.data?.status === "waiting"}
              <PlayerCardPreparationContent status={player.status} />
            {:else}
              <PlayerCardPlayingContent role={player.role ?? "Waiting..."} />
            {/if}
          </PlayerCard>
        {/each}
      {/if}
    </div>
  </div>
</div>
