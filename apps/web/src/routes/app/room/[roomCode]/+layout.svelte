<script lang="ts">
  import { onDestroy } from "svelte";
  import { page } from "$app/state";
  import { createWsClient, getSessionStore, getApiClient, type WsClient } from "$lib/core";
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
  } from "$lib/modules/game/core";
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
    if (!statePromise) statePromise = fetchRoomState(apiClient, roomCode);
    return statePromise;
  };

  let playersCollection = $state<ReturnType<typeof createPlayersCollection> | undefined>();
  let gameStateCollection = $state<ReturnType<typeof createGameStateCollection> | undefined>();
  let rolesCollection = $state<ReturnType<typeof createRolesCollection> | undefined>();
  let questionsCollection = $state<ReturnType<typeof createQuestionsCollection> | undefined>();

  $effect(() => {
    if (!wsClient) return;

    playersCollection = createPlayersCollection({
      wsClient,
      fetchInitial: () => getState().then((s) => s.players),
    });

    gameStateCollection = createGameStateCollection({
      wsClient,
      fetchInitial: () => getState().then((s) => s.game),
    });

    rolesCollection = createRolesCollection({ wsClient });

    questionsCollection = createQuestionsCollection({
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
