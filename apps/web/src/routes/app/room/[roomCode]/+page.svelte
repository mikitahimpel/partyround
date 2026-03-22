<script lang="ts">
  import { page } from "$app/stores";
  import { onDestroy } from "svelte";
  import { createWsClient } from "$lib/core";
  import {
    setPlayersContext,
    setGameStateContext,
    setRolesContext,
    setActionsContext,
    createPlayersCollection,
    createGameStateCollection,
    createRolesCollection,
  } from "$lib/modules/game";
  import { fetchRoomState } from "$lib/modules/game/room-state-fetcher";
  import { RoomLobby } from "$lib/modules/room";
  import { useLiveQuery } from "@tanstack/svelte-db";

  const roomCode = $page.params.roomCode;
  const userId = localStorage.getItem("userId") ?? "anonymous";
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

  const gameState = useLiveQuery((q) => q.from({ game: gameStateCollection }));

  onDestroy(() => wsClient.close());
</script>

<div class="min-h-screen p-6">
  <div class="max-w-4xl mx-auto">
    <div class="flex justify-between items-center mb-8">
      <h1 class="text-3xl font-bold text-white">Room: {roomCode}</h1>
      <a href="/app/dashboard" class="text-white/60 hover:text-white">← Back</a>
    </div>

    {#if !gameState.isReady}
      <p class="text-white/60">Connecting...</p>
    {:else if gameState.data.length === 0 || gameState.data[0]?.status === "waiting"}
      <RoomLobby />
    {:else}
      <p class="text-white/60">Game in progress: {gameState.data[0]?.status}</p>
    {/if}
  </div>
</div>
