<script lang="ts">
  import { page } from "$app/state";
  import { getSessionStore, getApiClient } from "$lib/core";
  import {
    getPlayersContext,
    getGameStateContext,
    getActionsContext,
    LobbyPhase,
    FinishedPhase,
  } from "$lib/modules/game/core";
  import { WhoAmIGame } from "$lib/modules/game/who-am-i";
  import { QuizGame } from "$lib/modules/game/quiz";
  import { fetchRoomByCode } from "$lib/modules/room";
  import { useLiveQuery } from "@tanstack/svelte-db";
  import type { GameModeId } from "@party-games/schema";

  const roomCode = page.params.roomCode ?? "";
  const userId = getSessionStore().getUserId() ?? "anonymous";
  const apiClient = getApiClient();

  const { collection: playersCollection } = getPlayersContext();
  const { collection: gameStateCollection } = getGameStateContext();
  const { sendAction } = getActionsContext();

  const players = useLiveQuery((q) => q.from({ p: playersCollection }));
  const gameState = useLiveQuery((q) => q.from({ g: gameStateCollection }));

  const currentStatus = $derived(gameState.data?.[0]?.status ?? "waiting");
  const currentPlayer = $derived(players.data.find((p) => p.userId === userId));
  const isAdmin = $derived(currentPlayer?.isAdmin ?? false);
  const allReady = $derived(
    players.data.length >= 2 && players.data.every((p) => p.status === "ready"),
  );

  let roomMode = $state<GameModeId>("who-am-i");
  fetchRoomByCode(apiClient, roomCode).then((room) => { roomMode = room.mode; });
</script>

{#if !gameState.isReady}
  <p class="app-loading-state">Loading game state...</p>

{:else}
  {#key currentStatus}
    <div class="animate-fade-in">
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
          questionIndex={gameState.data?.[0]?.activeRolePosition ?? 0}
          totalQuestions={0}
          currentQuestion={undefined}
        />

      {:else}
        <WhoAmIGame status={currentStatus} {isAdmin} />
      {/if}
    </div>
  {/key}
{/if}
