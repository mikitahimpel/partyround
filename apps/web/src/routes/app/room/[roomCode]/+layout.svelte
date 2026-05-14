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
    <span class="public-kicker">{room?.name ?? roomCode}</span>
    <span class="room-round-meta__cell">{m.room_layout_mode_label()} <strong>{modeLabel}</strong></span>
    <span class="room-round-meta__sep">·</span>
    <span class="room-round-meta__cell">
      {m.room_layout_seats_label()} <strong>{room ? m.room_layout_seats_value({ count: room.maxPlayers }) : m.room_layout_seats_unknown()}</strong>
    </span>
    <span class="room-round-meta__sep">·</span>
    <span class="room-round-meta__cell">{m.room_layout_code_label()} <strong>{roomCode}</strong></span>
    <span class="room-round-meta__signal" class:is-warning={!connected || loadError}>
      <i></i>
      {signalLabel}
    </span>
  </div>

  {#if !connected && !loadError}
    <div class="app-alert app-alert--warning" role="status" aria-live="assertive">
      {m.room_layout_reconnecting()}
    </div>
  {/if}

  <div class="room-grid">
    <main class="room-stage-card">
      {#if loadError}
        <div class="app-alert app-alert--error" role="alert">
          {m.room_layout_load_error()}
        </div>
      {:else if !ready}
        <div class="app-loading-state">{m.room_layout_connecting()}</div>
      {:else}
        {@render children()}
      {/if}
    </main>

    <aside class="room-rail">
      <div class="room-code-card">
        <span class="room-code-card__kicker">{m.room_layout_code_card_kicker()}</span>
        <div class="room-code-card__code">{roomCode}</div>
        <p class="room-code-card__help">
          {m.room_layout_code_card_help()}
        </p>
        <div class="room-code-card__actions">
          <InviteButton {roomCode} />
        </div>
      </div>

      <div class="room-share-card">
        <span class="public-kicker">{m.room_layout_next_kicker()}</span>
        <Button href="/app/dashboard" variant="secondary" size="sm" class="room-back-button">
          <ArrowLeft />
          {m.room_layout_back_to_dashboard()}
        </Button>
      </div>
    </aside>
  </div>
</div>

<style>
  :global(.room-back-button) {
    width: 100%;
  }

  .room-page {
    width: min(100%, 78rem);
    margin-inline: auto;
    padding: clamp(0.85rem, 2.5vw, 1.75rem) clamp(1.5rem, 5vw, 3rem) 4rem;
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
  }

  .room-page :global(.app-title) {
    max-width: none;
    font-size: clamp(2rem, 4vw, 3.2rem);
    line-height: 0.98;
  }

  .room-page :global(.app-copy) {
    max-width: 46rem;
  }

  /* Design's "round meta" strip at the top of the live room */
  .room-round-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.9rem;
    padding: 0.78rem 1.15rem;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: 0.5rem;
    color: #525258;
    font-size: 0.82rem;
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

  /* Design's 2-col grid: stage card + right rail */
  .room-grid {
    display: grid;
    grid-template-columns: 1fr 22.5rem;
    gap: 1.15rem;
    align-items: start;
  }

  @media (max-width: 900px) {
    .room-grid {
      grid-template-columns: 1fr;
    }
  }

  .room-stage-card {
    position: relative;
    overflow: hidden;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: 0.5rem;
    box-shadow: 0 18px 44px rgba(16, 16, 20, 0.06);
    padding: 1.5rem;
  }

  .room-rail {
    display: flex;
    flex-direction: column;
    gap: 0.875rem;
  }

  .room-code-card {
    position: relative;
    overflow: hidden;
    padding: 1.4rem;
    color: rgba(255, 255, 255, 0.92);
    background:
      radial-gradient(circle at 86% 30%, rgba(245, 215, 92, 0.18), transparent 12rem),
      radial-gradient(circle at 18% 14%, rgba(35, 183, 210, 0.18), transparent 14rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: 0.5rem;
    box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
  }

  .room-code-card::before {
    position: absolute;
    inset: 0 0 auto;
    height: 3px;
    pointer-events: none;
    content: "";
    background: linear-gradient(90deg, #23b7d2, #7a5cff 38%, #ff6a3d 72%, #f5d75c);
  }

  .room-code-card__kicker {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.32rem 0.6rem;
    color: #fff;
    font-size: 0.7rem;
    font-weight: 720;
    text-transform: uppercase;
    letter-spacing: 0;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 999px;
  }

  .room-code-card__kicker::before {
    width: 0.42rem;
    height: 0.42rem;
    content: "";
    background: #f5d75c;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(245, 215, 92, 0.22);
  }

  .room-code-card__code {
    margin-top: 0.8rem;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 2.6rem;
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0.04em;
  }

  .room-code-card__help {
    margin: 0.55rem 0 0;
    color: rgba(255, 255, 255, 0.65);
    font-size: 0.78rem;
  }

  .room-code-card__actions {
    margin-top: 0.9rem;
  }

  .room-code-card__actions :global(.invite-button) {
    color: #101014;
    background: #fff;
    border-color: rgba(255, 255, 255, 0.9);
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.28);
  }

  .room-code-card__actions :global(.invite-button:hover) {
    color: #101014;
    background: #fff;
    border-color: #fff;
    box-shadow: 0 14px 32px rgba(0, 0, 0, 0.34);
  }

  .room-share-card {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    padding: 1rem 1.15rem;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: 0.5rem;
    box-shadow: 0 14px 30px rgba(16, 16, 20, 0.06);
  }

  .app-alert--warning {
    color: #92400e;
    background: rgba(255, 251, 235, 0.78);
    border-color: rgba(245, 158, 11, 0.24);
  }

  @media (max-width: 640px) {
    .room-page {
      padding-inline: 0.75rem;
      padding-bottom: 5.5rem;
    }

    .room-page :global(.app-title) {
      font-size: 2.25rem;
    }
  }
</style>
