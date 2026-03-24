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
  import { fetchRoomByCode, InviteButton } from "$lib/modules/room";
  import type { GameModeId } from "@party-games/schema";

  let { children } = $props();

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();
  const roomCode = page.params.roomCode ?? "";
  const userId = sessionStore.getUserId() ?? "anonymous";

  let ready = $state(false);
  let connected = $state(true);
  let wsClient = $state<WsClient | null>(null);

  let playersCollection = $state<ReturnType<typeof createPlayersCollection> | undefined>();
  let gameStateCollection = $state<ReturnType<typeof createGameStateCollection> | undefined>();
  let rolesCollection = $state<ReturnType<typeof createRolesCollection> | undefined>();

  // Set contexts synchronously with getter-based objects so children
  // always have access, even before WS connects. The getters read
  // from $state variables that update when collections are ready.
  setPlayersContext({
    get collection() { return playersCollection!; },
    userId,
  });
  setGameStateContext({
    get collection() { return gameStateCollection!; },
  });
  setRolesContext({
    get collection() { return rolesCollection!; },
  });
  setActionsContext({
    sendAction: (action: string, payload: unknown) => wsClient?.sendAction(action, payload),
  });

  let statePromise: ReturnType<typeof fetchRoomState> | undefined;
  const getState = () => {
    if (!statePromise) statePromise = fetchRoomState(apiClient, roomCode);
    return statePromise;
  };

  fetchRoomByCode(apiClient, roomCode).then((room) => {
    const ws = createWsClient(roomCode, userId, room.mode);
    wsClient = ws;

    ws.onConnectionChange((isConnected) => {
      connected = isConnected;
    });

    playersCollection = createPlayersCollection({
      wsClient: ws,
      fetchInitial: () => getState().then((s) => s.players),
    });
    gameStateCollection = createGameStateCollection({
      wsClient: ws,
      fetchInitial: () => getState().then((s) => s.game),
    });
    rolesCollection = createRolesCollection({ wsClient: ws });

    ready = true;
  });

  onDestroy(() => wsClient?.close());
</script>

<div class="min-h-screen p-6">
  <div class="max-w-4xl mx-auto space-y-6">
    <div class="flex justify-between items-center">
      <h1 class="text-3xl font-bold text-white">Room: {roomCode}</h1>
      <div class="flex items-center gap-3">
        <InviteButton {roomCode} />
        <a href="/app/dashboard" class="text-white/60 hover:text-white">Back</a>
      </div>
    </div>

    {#if !connected}
      <div class="rounded-lg bg-yellow-500/20 border border-yellow-500/40 px-4 py-2 text-yellow-200 text-sm" role="status" aria-live="assertive">
        Reconnecting...
      </div>
    {/if}

    {#if !ready}
      <p class="text-white/60">Connecting...</p>
    {:else}
      {@render children()}
    {/if}
  </div>
</div>
