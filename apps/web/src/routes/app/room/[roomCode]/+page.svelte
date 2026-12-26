<script lang="ts">
  import { page } from "$app/state";
  import { getSessionStore, getApiClient } from "$lib/core";
  import {
    getPlayersContext,
    getGameStateContext,
    getQuestionsContext,
    getActionsContext,
    LobbyPhase,
  } from "$lib/modules/game/core";
  import { WhoAmIGame } from "$lib/modules/game/who-am-i";
  import { QuizGame } from "$lib/modules/game/quiz";
  import { fetchRoomByCode } from "$lib/modules/room";
  import { useLiveQuery } from "@tanstack/svelte-db";
  import type { GameModeId, QuizTeamMode } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import RoomLoadingState from "./room-loading-state.svelte";

  const roomCode = page.params.roomCode ?? "";
  const userId = getSessionStore().getUserId() ?? "anonymous";
  const apiClient = getApiClient();

  const { collection: playersCollection } = getPlayersContext();
  const { collection: gameStateCollection } = getGameStateContext();
  const { collection: questionsCollection } = getQuestionsContext();
  const { sendRoom } = getActionsContext();

  const players = useLiveQuery((q) => q.from({ p: playersCollection }));
  const gameState = useLiveQuery((q) => q.from({ g: gameStateCollection }));
  const questions = useLiveQuery((q) => q.from({ q: questionsCollection }));

  const currentStatus = $derived(gameState.data?.[0]?.status ?? "waiting");
  const currentPlayer = $derived(players.data.find((p) => p.userId === userId));
  const isAdmin = $derived(currentPlayer?.isAdmin ?? false);
  const allReady = $derived(
    players.data.length >= 2 && players.data.every((p) => p.status === "ready"),
  );
  const currentRound = $derived(gameState.data?.[0]?.activeRound ?? null);
  const questionIndex = $derived(gameState.data?.[0]?.activeRolePosition ?? 0);
  const roundQuestions = $derived(
    currentRound === null
      ? []
      : questions.data
          .filter((question) => question.round === currentRound)
          .sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
  );
  const currentQuestion = $derived(roundQuestions[questionIndex]);

  let roomMode = $state<GameModeId>("who-am-i");
  let teamMode = $state<QuizTeamMode>("ffa");
  let maxPlayers = $state<number | null>(null);
  fetchRoomByCode(apiClient, roomCode).then((room) => {
    roomMode = room.mode;
    teamMode = room.settings.teamMode ?? "ffa";
    maxPlayers = room.maxPlayers;
  });
</script>

<svelte:head>
  <title>{m.room_lobby_head_title({ code: roomCode })}</title>
</svelte:head>

{#if !gameState.isReady}
  <RoomLoadingState />

{:else}
  {#key currentStatus}
    <div class="phase-stage">
      {#if currentStatus === "waiting" || currentStatus === "starting"}
        <LobbyPhase
          players={players.data}
          currentUserId={userId}
          {isAdmin}
          isReady={currentPlayer?.status === "ready"}
          {allReady}
          {roomCode}
          {maxPlayers}
          isStarting={currentStatus === "starting"}
          onReady={() => sendRoom({ _tag: "Ready" })}
          onStart={() => sendRoom({ _tag: "Start" })}
        />

      {:else if roomMode === "quiz"}
        <QuizGame
          status={currentStatus}
          {roomCode}
          {isAdmin}
          currentUserId={userId}
          {teamMode}
          {questionIndex}
          questions={roundQuestions}
          {currentQuestion}
        />

      {:else}
        <WhoAmIGame status={currentStatus} {isAdmin} />
      {/if}
    </div>
  {/key}
{/if}

<style>
  .phase-stage {
    animation: phase-stage-enter 500ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  @keyframes phase-stage-enter {
    0% {
      opacity: 0;
      transform: translateY(12px);
    }
    20% {
      opacity: 0;
      transform: translateY(12px);
    }
    100% {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .phase-stage {
      animation: none;
    }
  }
</style>
