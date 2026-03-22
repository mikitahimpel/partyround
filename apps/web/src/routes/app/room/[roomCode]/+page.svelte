<script lang="ts">
  import { onDestroy } from "svelte";
  import { page } from "$app/state";
  import { createWsClient } from "$lib/core/ws-client";
  import { getSessionStore } from "$lib/core";
  import {
    setPlayersContext,
    setGameStateContext,
    setRolesContext,
    setActionsContext,
    createPlayersCollection,
    createGameStateCollection,
    createRolesCollection,
    fetchRoomState,
  } from "$lib/modules/game";
  import { useLiveQuery } from "@tanstack/svelte-db";

  const sessionStore = getSessionStore();
  const roomCode = page.params.roomCode ?? "";
  const userId = sessionStore.getUserId() ?? "anonymous";
  const wsClient = createWsClient(roomCode, userId);

  let statePromise: ReturnType<typeof fetchRoomState> | undefined;
  const getState = () => {
    if (!statePromise) statePromise = fetchRoomState(roomCode);
    return statePromise;
  };

  const playersCollection = createPlayersCollection({
    wsClient,
    fetchInitial: () => getState().then((s) => s.players),
  });

  const gameStateCollection = createGameStateCollection({
    wsClient,
    fetchInitial: () => getState().then((s) => s.game),
  });

  const rolesCollection = createRolesCollection({ wsClient });

  setPlayersContext({ collection: playersCollection, userId });
  setGameStateContext({ collection: gameStateCollection });
  setRolesContext({ collection: rolesCollection });
  setActionsContext(wsClient);

  const players = useLiveQuery((q) => q.from({ p: playersCollection }));
  const gameState = useLiveQuery((q) => q.from({ g: gameStateCollection }));

  const currentStatus = $derived(gameState.data?.[0]?.status ?? "waiting");

  onDestroy(() => wsClient.close());
</script>

<div class="min-h-screen p-6">
  <div class="max-w-4xl mx-auto">
    <div class="flex justify-between items-center mb-8">
      <h1 class="text-3xl font-bold text-white">Room: {roomCode}</h1>
      <a href="/app/dashboard" class="text-white/60 hover:text-white">Back</a>
    </div>

    {#if !gameState.isReady}
      <p class="text-white/60">Connecting...</p>
    {:else if currentStatus === "waiting"}
      <p class="text-white">Lobby — {players.data.length} players</p>
    {:else}
      <p class="text-white/60">Game in progress: {currentStatus}</p>
    {/if}
  </div>
</div>
