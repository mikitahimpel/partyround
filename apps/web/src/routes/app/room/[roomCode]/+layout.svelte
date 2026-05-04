<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { page } from "$app/state";
  import { ArrowLeft } from "@lucide/svelte";
  import { createWsClient, getSessionStore, getApiClient, type WsClient } from "$lib/core";
  import {
    setPlayersContext,
    setGameStateContext,
    setRolesContext,
    setQuestionsContext,
    setAnswersContext,
    setTeamsContext,
    setActionsContext,
    createPlayersCollection,
    createGameStateCollection,
    createRolesCollection,
    createQuestionsCollection,
    createAnswersCollection,
    createTeamsCollection,
    fetchRoomState,
  } from "$lib/modules/game/core";
  import { fetchRoomByCode, InviteButton } from "$lib/modules/room";
  import { Button } from "$lib/ui/components/button";

  let { children } = $props();

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();
  const roomCode = page.params.roomCode ?? "";
  const userId = sessionStore.getUserId() ?? "anonymous";
  const token = sessionStore.getToken();

  let ready = $state(false);
  let connected = $state(true);
  let wsClient = $state<WsClient | null>(null);

  let playersCollection = $state<ReturnType<typeof createPlayersCollection> | undefined>();
  let gameStateCollection = $state<ReturnType<typeof createGameStateCollection> | undefined>();
  let rolesCollection = $state<ReturnType<typeof createRolesCollection> | undefined>();
  let questionsCollection = $state<ReturnType<typeof createQuestionsCollection> | undefined>();
  let answersCollection = $state<ReturnType<typeof createAnswersCollection> | undefined>();
  let teamsCollection = $state<ReturnType<typeof createTeamsCollection> | undefined>();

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
  setQuestionsContext({
    get collection() { return questionsCollection!; },
  });
  setAnswersContext({
    get collection() { return answersCollection!; },
  });
  setTeamsContext({
    get collection() { return teamsCollection!; },
  });
  setActionsContext({
    sendAction: (action: string, payload: unknown) => wsClient?.sendAction(action, payload),
  });

  let statePromise: ReturnType<typeof fetchRoomState> | undefined;
  const getState = () => {
    if (!statePromise) statePromise = fetchRoomState(apiClient, roomCode, token);
    return statePromise;
  };

  onMount(() => {
    fetchRoomByCode(apiClient, roomCode).then((room) => {
      const ws = createWsClient(roomCode, userId, room.mode, token);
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
      rolesCollection = createRolesCollection({
        wsClient: ws,
        fetchInitial: () => getState().then((s) => s.roles),
      });
      questionsCollection = createQuestionsCollection({
        wsClient: ws,
        fetchInitial: () => getState().then((s) => s.questions),
      });
      answersCollection = createAnswersCollection({
        wsClient: ws,
        fetchInitial: () => getState().then((s) => s.answers),
      });
      teamsCollection = createTeamsCollection({
        wsClient: ws,
        fetchInitial: () => getState().then((s) => s.teams),
      });

      ready = true;
    });
  });

  onDestroy(() => wsClient?.close());
</script>

<div class="app-page room-page space-y-6">
  <section class="room-command-bar">
    <div class="space-y-3">
      <span class="public-kicker">Live room</span>
      <div>
        <h1 class="app-title">Room {roomCode}</h1>
        <p class="app-copy">Keep the lobby moving toward the next reveal.</p>
      </div>
    </div>
    <div class="room-command-stack">
      <div class="room-live-module" aria-label={connected ? "Room connected" : "Room reconnecting"}>
        <div>
          <span><i class:room-live-module__dot--warning={!connected}></i> Signal</span>
          <span>{connected ? "Live" : "Syncing"}</span>
        </div>
        <strong>{roomCode}</strong>
      </div>
      <div class="room-command-actions">
        <InviteButton {roomCode} />
        <Button href="/app/dashboard" variant="outline" size="sm">
          <ArrowLeft />
          Rooms
        </Button>
      </div>
    </div>
  </section>

  {#if !connected}
    <div class="app-alert app-alert--warning" role="status" aria-live="assertive">
      Reconnecting...
    </div>
  {/if}

  <section class="room-content-panel">
    {#if !ready}
      <div class="app-loading-state">Connecting...</div>
    {:else}
      {@render children()}
    {/if}
  </section>
</div>
