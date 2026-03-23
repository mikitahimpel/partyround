<script lang="ts">
  import { onDestroy } from "svelte";
  import { page } from "$app/state";
  import { createWsClient, getSessionStore, getApiClient } from "$lib/core";
  import type { WsClient } from "$lib/core/ws-client";
  import {
    setPlayersContext,
    setGameStateContext,
    setRolesContext,
    setActionsContext,
    createPlayersCollection,
    createGameStateCollection,
    createRolesCollection,
    createQuestionsCollection,
    fetchRoomState,
  } from "$lib/modules/game";
  import { fetchRoomByCode } from "$lib/modules/room";
  import type { GameModeId } from "@party-games/schema";

  let { children } = $props();

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();
  const roomCode = page.params.roomCode ?? "";
  const userId = sessionStore.getUserId() ?? "anonymous";

  let wsClient = $state<WsClient | null>(null);
  let roomMode = $state<GameModeId>("who-am-i");

  fetchRoomByCode(apiClient, roomCode).then((room) => {
    roomMode = room.mode;
    wsClient = createWsClient(roomCode, userId, room.mode);
  });

  let statePromise: ReturnType<typeof fetchRoomState> | undefined;
  const getState = () => {
    if (!statePromise) statePromise = fetchRoomState(roomCode);
    return statePromise;
  };

  const playersCollection = $derived.by(() => {
    if (!wsClient) return undefined;
    return createPlayersCollection({
      wsClient,
      fetchInitial: () => getState().then((s) => s.players),
    });
  });

  const gameStateCollection = $derived.by(() => {
    if (!wsClient) return undefined;
    return createGameStateCollection({
      wsClient,
      fetchInitial: () => getState().then((s) => s.game),
    });
  });

  const rolesCollection = $derived.by(() => {
    if (!wsClient) return undefined;
    return createRolesCollection({ wsClient });
  });

  const questionsCollection = $derived.by(() => {
    if (!wsClient) return undefined;
    return createQuestionsCollection({
      wsClient,
      fetchInitial: () => getState().then((s) => s.questions),
    });
  });

  $effect(() => {
    if (!wsClient || !playersCollection || !gameStateCollection || !rolesCollection) return;
    setPlayersContext({ collection: playersCollection, userId });
    setGameStateContext({ collection: gameStateCollection });
    setRolesContext({ collection: rolesCollection });
    setActionsContext(wsClient);
  });

  onDestroy(() => wsClient?.close());
</script>

<div class="min-h-screen p-6">
  <div class="max-w-4xl mx-auto space-y-6">
    <div class="flex justify-between items-center">
      <h1 class="text-3xl font-bold text-white">Room: {roomCode}</h1>
      <a href="/app/dashboard" class="text-white/60 hover:text-white">Back</a>
    </div>

    {#if !wsClient || !playersCollection || !gameStateCollection}
      <p class="text-white/60">Connecting...</p>
    {:else}
      {@render children()}
    {/if}
  </div>
</div>
