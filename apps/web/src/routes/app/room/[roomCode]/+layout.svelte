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
  import { fetchRoomByCode } from "$lib/modules/room";
  import { Alert, LoadingState } from "$lib/ui/components/alert";
  import { PublicKicker } from "$lib/components/layout";
  import type { GameModeId, Room } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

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
  const signalLabel = $derived(
    loadError ? m.room_layout_signal_offline() : connected ? m.room_layout_signal_live() : m.room_layout_signal_syncing(),
  );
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
    if (mode === "quiz") return m.room_layout_mode_quiz();
    if (mode === "who-am-i") return m.room_layout_mode_whoami();
    return m.room_layout_mode_loading();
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
        loadError = error instanceof Error ? error.message : m.room_layout_load_error();
      });
  });

  onDestroy(() => wsClient?.close());
</script>

<div class="room-page">
  <div class="room-round-meta" aria-label={m.room_layout_status_aria()}>
    <a class="room-round-meta__back" href="/app/dashboard" aria-label={m.room_layout_back_to_dashboard()}>
      <ArrowLeft />
    </a>
    <PublicKicker>{room?.name ?? roomCode}</PublicKicker>
    <span class="room-round-meta__cell">{m.room_layout_mode_label()} <strong>{modeLabel}</strong></span>
    <span class="room-round-meta__sep">·</span>
    <span class="room-round-meta__cell">
      {m.room_layout_seats_label()} <strong>{room ? m.room_layout_seats_value({ count: room.maxPlayers }) : m.room_layout_seats_unknown()}</strong>
    </span>
    <span
      class="room-round-meta__signal"
      class:is-warning={!connected || loadError}
      aria-live="polite"
    >
      <i></i>
      {loadError ? m.room_layout_signal_offline() : !connected ? m.room_layout_reconnecting() : signalLabel}
    </span>
  </div>

  <main class="room-stage-card">
    {#if loadError}
      <Alert variant="error">{m.room_layout_load_error()}</Alert>
    {:else if !ready}
      <LoadingState>{m.room_layout_connecting()}</LoadingState>
    {:else}
      {@render children()}
    {/if}
  </main>
</div>

<style>
  .room-page {
    width: min(100%, 64rem);
    margin-inline: auto;
    padding: clamp(0.85rem, 2.5vw, 1.75rem) clamp(1.5rem, 5vw, 3rem) 4rem;
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
  }

  .room-round-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.9rem;
    padding: 0.6rem 0.7rem 0.6rem 0.6rem;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    color: #525258;
    font-size: 0.82rem;
  }

  .room-round-meta__back {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    color: rgba(16, 16, 20, 0.62);
    background: transparent;
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
    transition:
      background 160ms,
      color 160ms,
      border-color 160ms;
  }

  .room-round-meta__back:hover {
    color: #101014;
    background: rgba(16, 16, 20, 0.05);
    border-color: rgba(16, 16, 20, 0.16);
  }

  .room-round-meta__back :global(svg) {
    width: 1rem;
    height: 1rem;
  }

  .room-round-meta__cell {
    display: inline-flex;
    align-items: center;
    gap: 0.32rem;
  }

  .room-round-meta__cell strong {
    color: #101014;
    font-weight: 720;
  }

  .room-round-meta__sep {
    color: #cdcdd3;
  }

  .room-round-meta__signal {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    margin-left: auto;
    padding: 0.32rem 0.78rem;
    color: #047857;
    font-size: 0.78rem;
    font-weight: 720;
    letter-spacing: 0.04em;
    background: rgba(16, 185, 129, 0.13);
    border-radius: 999px;
  }

  .room-round-meta__signal i {
    width: 0.42rem;
    height: 0.42rem;
    background: #16a34a;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.18);
  }

  .room-round-meta__signal.is-warning {
    color: #9a3412;
    background: rgba(255, 106, 61, 0.14);
  }

  .room-round-meta__signal.is-warning i {
    background: #ff6a3d;
    box-shadow: 0 0 0 4px rgba(255, 106, 61, 0.18);
  }

  .room-stage-card {
    position: relative;
    overflow: hidden;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow: 0 18px 44px rgba(16, 16, 20, 0.06);
    padding: clamp(1rem, 3vw, 1.75rem);
  }

  @media (max-width: 640px) {
    .room-page {
      padding-inline: 0.75rem;
      padding-bottom: 5.5rem;
    }

    .room-round-meta {
      gap: 0.55rem;
      font-size: 0.78rem;
    }
  }
</style>
