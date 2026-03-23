<script lang="ts">
  import { page } from "$app/state";
  import { getSessionStore } from "$lib/core";
  import {
    getPlayersContext,
    getGameStateContext,
    getRolesContext,
    getActionsContext,
    LobbyPhase,
    RoundEndedPhase,
    CreateRoleForm,
    GuessRoleForm,
    RoleCard,
    QuizConfigForm,
    QuizPlayingPhase,
    Scoreboard,
  } from "$lib/modules/game";
  import { fetchRoomByCode } from "$lib/modules/room";
  import { getApiClient } from "$lib/core";
  import { Button } from "$lib/ui/components/button";
  import { useLiveQuery } from "@tanstack/svelte-db";
  import type { GameModeId } from "@party-games/schema";

  const roomCode = page.params.roomCode ?? "";
  const sessionStore = getSessionStore();
  const apiClient = getApiClient();
  const userId = sessionStore.getUserId() ?? "anonymous";

  const { collection: playersCollection } = getPlayersContext();
  const { collection: gameStateCollection } = getGameStateContext();
  const { collection: rolesCollection } = getRolesContext();
  const { sendAction } = getActionsContext();

  const players = useLiveQuery((q) => q.from({ p: playersCollection }));
  const gameState = useLiveQuery((q) => q.from({ g: gameStateCollection }));
  const roles = useLiveQuery((q) => q.from({ r: rolesCollection }));

  const currentStatus = $derived(gameState.data?.[0]?.status ?? "waiting");
  const currentPlayer = $derived(players.data.find((p) => p.userId === userId));
  const isAdmin = $derived(currentPlayer?.isAdmin ?? false);
  const allReady = $derived(
    players.data.length >= 2 && players.data.every((p) => p.status === "ready"),
  );

  let roomMode = $state<GameModeId>("who-am-i");
  fetchRoomByCode(apiClient, roomCode).then((room) => {
    roomMode = room.mode;
  });
</script>

{#if !gameState.isReady}
  <p class="text-white/60">Loading game state...</p>

{:else if currentStatus === "waiting"}
  <LobbyPhase
    players={players.data}
    currentUserId={userId}
    {isAdmin}
    isReady={currentPlayer?.status === "ready"}
    {allReady}
    onReady={() => sendAction("ready", {})}
    onStart={() => sendAction("start", {})}
  />

{:else if currentStatus === "planning"}
  {#if roomMode === "quiz"}
    <h2 class="text-2xl font-bold text-white">Quiz Setup</h2>
    {#if isAdmin}
      <QuizConfigForm {roomCode} />
    {:else}
      <p class="text-white/60 text-center">Waiting for the host to configure the quiz...</p>
    {/if}
  {:else}
    <h2 class="text-2xl font-bold text-white">Assign Roles</h2>
    <CreateRoleForm />
  {/if}

{:else if currentStatus === "playing"}
  {#if roomMode === "quiz"}
    <QuizPlayingPhase
      currentQuestion={undefined}
      questionIndex={gameState.data?.[0]?.activeRolePosition ?? 0}
      totalQuestions={0}
      onSubmitAnswer={(answer) => sendAction("submit-answer", answer)}
    />
  {:else}
    <h2 class="text-2xl font-bold text-white">Who Am I?</h2>
    <div class="grid gap-3 md:grid-cols-2">
      {#each roles.data as role}
        <RoleCard {role} isCurrentUser={role.createdTo === userId} />
      {/each}
    </div>
    <GuessRoleForm />
  {/if}

{:else if currentStatus === "round-ended"}
  <RoundEndedPhase
    mode={roomMode}
    players={players.data}
    roles={roles.data}
    currentUserId={userId}
    {isAdmin}
    onNextRound={() => sendAction("next-round", {})}
  />

{:else if currentStatus === "finished"}
  <h2 class="text-2xl font-bold text-white">Game Over</h2>
  <Scoreboard entries={players.data.map((p) => ({
    name: p.userId, score: 0, correctCount: 0, totalCount: 0,
  }))} />
  <Button href="/app/dashboard" class="w-full" size="lg">Back to Dashboard</Button>
{/if}
