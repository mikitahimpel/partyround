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
  import type { GameModeId, Room } from "@partyround/schema";

  let { children } = $props();

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();
  const roomCode = page.params.roomCode ?? "";
  const userId = sessionStore.getUserId() ?? "anonymous";
  const token = sessionStore.getToken();

  let ready = $state(false);
  let connected = $state(true);
  let loadError = $state<string | null>(null);
  let wsClient = $state<WsClient | null>(null);
  let room = $state<Room | null>(null);
  const signalLabel = $derived(loadError ? "Offline" : connected ? "Live" : "Syncing");
  const modeLabel = $derived(roomModeLabel(room?.mode));

  let playersCollection = $state<ReturnType<typeof createPlayersCollection> | undefined>();
  let gameStateCollection = $state<ReturnType<typeof createGameStateCollection> | undefined>();
  let rolesCollection = $state<ReturnType<typeof createRolesCollection> | undefined>();
  let questionsCollection = $state<ReturnType<typeof createQuestionsCollection> | undefined>();
  let answersCollection = $state<ReturnType<typeof createAnswersCollection> | undefined>();
  let teamsCollection = $state<ReturnType<typeof createTeamsCollection> | undefined>();

  setPlayersContext({
    get collection() {
      return playersCollection!;
    },
    userId,
  });
  setGameStateContext({
    get collection() {
      return gameStateCollection!;
    },
  });
  setRolesContext({
    get collection() {
      return rolesCollection!;
    },
  });
  setQuestionsContext({
    get collection() {
      return questionsCollection!;
    },
  });
  setAnswersContext({
    get collection() {
      return answersCollection!;
    },
  });
  setTeamsContext({
    get collection() {
      return teamsCollection!;
    },
  });
  setActionsContext({
    sendAction: (action: string, payload: unknown) => wsClient?.sendAction(action, payload),
  });

  let statePromise: ReturnType<typeof fetchRoomState> | undefined;
  const getState = () => {
    if (!statePromise) statePromise = fetchRoomState(apiClient, roomCode, token);
    return statePromise;
  };

  function roomModeLabel(mode: GameModeId | undefined) {
    if (mode === "quiz") return "Quiz";
    if (mode === "who-am-i") return "Who Am I";
    return "Loading";
  }

  onMount(() => {
    fetchRoomByCode(apiClient, roomCode)
      .then((r) => {
        room = r;
        const ws = createWsClient(roomCode, userId, r.mode, token);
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
      })
      .catch((error: unknown) => {
        connected = false;
        loadError = error instanceof Error ? error.message : "Room could not be loaded.";
      });
  });

  onDestroy(() => wsClient?.close());
</script>

<div class="room-page">
  <div class="room-round-meta" aria-label="Room status">
    <span class="public-kicker">{room?.name ?? roomCode}</span>
    <span class="room-round-meta__cell">Mode <strong>{modeLabel}</strong></span>
    <span class="room-round-meta__sep">·</span>
    <span class="room-round-meta__cell">
      Seats <strong>{room ? `${room.maxPlayers} max` : "—"}</strong>
    </span>
    <span class="room-round-meta__sep">·</span>
    <span class="room-round-meta__cell">Code <strong>{roomCode}</strong></span>
    <span class="room-round-meta__signal" class:is-warning={!connected || loadError}>
      <i></i>
      {signalLabel}
    </span>
  </div>

  {#if !connected && !loadError}
    <div class="app-alert app-alert--warning" role="status" aria-live="assertive">
      Reconnecting...
    </div>
  {/if}

  <div class="room-grid">
    <main class="room-stage-card">
      {#if loadError}
        <div class="app-alert app-alert--error" role="alert">
          Could not load this room. Check the room code or try again in a moment.
        </div>
      {:else if !ready}
        <div class="app-loading-state">Connecting...</div>
      {:else}
        {@render children()}
      {/if}
    </main>

    <aside class="room-rail">
      <div class="room-code-card">
        <span class="room-code-card__kicker">Room code</span>
        <div class="room-code-card__code">{roomCode}</div>
        <p class="room-code-card__help">
          Share with the chat, the call, or the couch.
        </p>
        <div class="room-code-card__actions">
          <InviteButton {roomCode} />
        </div>
      </div>

      <div class="room-share-card">
        <span class="public-kicker">Where to next</span>
        <Button href="/app/dashboard" variant="secondary" size="sm" class="w-full">
          <ArrowLeft />
          Back to dashboard
        </Button>
      </div>
    </aside>
  </div>
</div>
