<script lang="ts">
  import { page } from "$app/state";
  import { getSessionStore, getApiClient } from "$lib/core";
  import {
    getPlayersContext,
    getGameStateContext,
    getQuestionsContext,
    getActionsContext,
    LobbyPhase,
    FinishedPhase,
  } from "$lib/modules/game/core";
  import { WhoAmIGame } from "$lib/modules/game/who-am-i";
  import { QuizGame } from "$lib/modules/game/quiz";
  import { fetchRoomByCode } from "$lib/modules/room";
  import { LoadingState } from "$lib/ui/components/alert";
  import { useLiveQuery } from "@tanstack/svelte-db";
  import type { GameModeId, QuizTeamMode } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  const roomCode = page.params.roomCode ?? "";
  const userId = getSessionStore().getUserId() ?? "anonymous";
  const apiClient = getApiClient();

  const { collection: playersCollection } = getPlayersContext();
  const { collection: gameStateCollection } = getGameStateContext();
  const { collection: questionsCollection } = getQuestionsContext();
  const { sendAction } = getActionsContext();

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
  fetchRoomByCode(apiClient, roomCode).then((room) => {
    roomMode = room.mode;
    teamMode = room.settings.teamMode ?? "ffa";
  });
</script>

<svelte:head>
  <title>{m.room_lobby_head_title({ code: roomCode })}</title>
</svelte:head>

{#if !gameState.isReady}
  <LoadingState>{m.room_lobby_loading_state()}</LoadingState>

{:else}
  {#key currentStatus}
    <div class="game-state-fade">
      {#if currentStatus === "waiting"}
        <LobbyPhase
          players={players.data}
          currentUserId={userId}
          {isAdmin}
          isReady={currentPlayer?.status === "ready"}
          {allReady}
          {roomCode}
          onReady={() => sendAction("ready", {})}
          onStart={() => sendAction("start", {})}
        />

      {:else if currentStatus === "finished"}
        <FinishedPhase players={players.data} />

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
  .game-state-fade {
    animation: room-state-fade-in 0.3s ease-out;
  }

  @keyframes room-state-fade-in {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .game-state-fade {
      animation: none;
    }
  }
</style>
