<script lang="ts">
  import { page } from "$app/stores";
  import { onDestroy } from "svelte";
  import { createWsConnection, sendAction as sendWsAction } from "$lib/core";
  import {
    setGameContext,
    createPlayersCollection,
    createGameStateCollection,
    createRolesCollection,
  } from "$lib/modules/game";
  import { RoomLobby } from "$lib/modules/room";
  import { useLiveQuery } from "@tanstack/svelte-db";

  const roomCode = $page.params.roomCode;
  const userId = localStorage.getItem("userId") ?? "anonymous";
  const stateUrl = `/api/ws/room/${roomCode}/state`;

  const ws = createWsConnection(roomCode, userId);

  const playersCollection = createPlayersCollection(ws, stateUrl);
  const gameStateCollection = createGameStateCollection(ws, stateUrl);
  const rolesCollection = createRolesCollection(ws);

  setGameContext({
    playersCollection,
    gameStateCollection,
    rolesCollection,
    ws,
    userId,
    sendAction: (action, payload) => sendWsAction(ws, action, payload),
  });

  const gameState = useLiveQuery((q) => q.from({ game: gameStateCollection }));

  onDestroy(() => {
    ws.close();
  });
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
      <!-- TODO: Render game mode views based on room mode -->
    {/if}
  </div>
</div>
