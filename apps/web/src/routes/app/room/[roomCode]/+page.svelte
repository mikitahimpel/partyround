<script lang="ts">
  import { onDestroy } from "svelte";
  import { page } from "$app/state";
  import { createWsClient, getSessionStore, getApiClient } from "$lib/core";
  import type { WsClient } from "$lib/core/ws-client";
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
    PlayerList,
    RoleCard,
    CreateRoleForm,
    GuessRoleForm,
    Scoreboard,
    QuestionCard,
    SingleSelectControl,
    MultiSelectControl,
    TextInputControl,
    QuizConfigForm,
  } from "$lib/modules/game";
  import { fetchRoomByCode } from "$lib/modules/room";
  import { Button } from "$lib/ui/components/button";
  import { useLiveQuery } from "@tanstack/svelte-db";
  import type { GameModeId } from "@party-games/schema";

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();
  const roomCode = page.params.roomCode ?? "";
  const userId = sessionStore.getUserId() ?? "anonymous";

  let roomMode = $state<GameModeId>("who-am-i");
  let wsClient = $state<WsClient | null>(null);

  fetchRoomByCode(apiClient, roomCode).then((room) => {
    roomMode = room.mode;
    wsClient = createWsClient(roomCode, userId, room.mode);
  });

  let statePromise: ReturnType<typeof fetchRoomState> | undefined;
  const getState = () => {
    if (!statePromise) statePromise = fetchRoomState(roomCode);
    return statePromise;
  };

  const playersCollection = $derived.by(() => {
    if (!wsClient) return undefined;
    return createPlayersCollection({
      wsClient,
      fetchInitial: () => getState().then((s) => s.players),
    });
  });

  const gameStateCollection = $derived.by(() => {
    if (!wsClient) return undefined;
    return createGameStateCollection({
      wsClient,
      fetchInitial: () => getState().then((s) => s.game),
    });
  });

  const rolesCollection = $derived.by(() => {
    if (!wsClient) return undefined;
    return createRolesCollection({ wsClient });
  });

  const questionsCollection = $derived.by(() => {
    if (!wsClient) return undefined;
    return createQuestionsCollection({
      wsClient,
      fetchInitial: () =>
        getState().then((s) => s.questions),
    });
  });

  $effect(() => {
    if (!wsClient || !playersCollection || !gameStateCollection || !rolesCollection) return;
    setPlayersContext({ collection: playersCollection, userId });
    setGameStateContext({ collection: gameStateCollection });
    setRolesContext({ collection: rolesCollection });
    setActionsContext(wsClient);
  });

  let selectedOption = $state<string | null>(null);
  let selectedOptions = $state<string[]>([]);
  let textAnswer = $state("");

  onDestroy(() => wsClient?.close());
</script>

<div class="min-h-screen p-6">
  <div class="max-w-4xl mx-auto space-y-6">
    <div class="flex justify-between items-center">
      <h1 class="text-3xl font-bold text-white">Room: {roomCode}</h1>
      <a href="/app/dashboard" class="text-white/60 hover:text-white">Back</a>
    </div>

    {#if !wsClient}
      <p class="text-white/60">Connecting...</p>
    {:else}
      {@const players = playersCollection ? useLiveQuery((q) => q.from({ p: playersCollection })) : { data: [], isReady: false }}
      {@const gameState = gameStateCollection ? useLiveQuery((q) => q.from({ g: gameStateCollection })) : { data: [], isReady: false }}
      {@const roles = rolesCollection ? useLiveQuery((q) => q.from({ r: rolesCollection })) : { data: [], isReady: false }}
      {@const questions = questionsCollection ? useLiveQuery((q) => q.from({ qu: questionsCollection })) : { data: [], isReady: false }}
      {@const currentStatus = gameState.data?.[0]?.status ?? "waiting"}
      {@const currentPlayer = players.data.find((p) => p.userId === userId)}
      {@const isAdmin = currentPlayer?.isAdmin ?? false}
      {@const allReady = players.data.length >= 2 && players.data.every((p) => p.status === "ready")}
      {@const currentQuestionIndex = gameState.data?.[0]?.activeRolePosition ?? 0}
      {@const currentQuestion = questions.data[currentQuestionIndex]}

      {#if !gameState.isReady}
        <p class="text-white/60">Connecting...</p>

      {:else if currentStatus === "waiting"}
        <h2 class="text-2xl font-bold text-white">Lobby ({players.data.length} players)</h2>
        <PlayerList players={players.data} currentUserId={userId} />
        <div class="flex gap-4">
          {#if currentPlayer && currentPlayer.status !== "ready"}
            <Button onclick={() => wsClient.sendAction("ready", {})} class="flex-1" size="lg">
              Ready
            </Button>
          {/if}
          {#if isAdmin}
            <Button onclick={() => wsClient.sendAction("start", {})} disabled={!allReady} class="flex-1" size="lg">
              Start Game
            </Button>
          {/if}
        </div>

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
          <h2 class="text-2xl font-bold text-white">Quiz</h2>
          {#if currentQuestion}
            <QuestionCard
              questionText={currentQuestion.question}
              questionNumber={currentQuestionIndex + 1}
              totalQuestions={questions.data.length}
              difficulty={currentQuestion.difficulty}
              points={currentQuestion.points}
            >
              {#if currentQuestion.controlType === "single-select"}
                <SingleSelectControl
                  options={currentQuestion.options}
                  selected={selectedOption}
                  onSelect={(id) => { selectedOption = id; }}
                />
                <div class="mt-4">
                  <Button onclick={() => {
                    if (selectedOption) {
                      wsClient.sendAction("submit-answer", {
                        questionId: currentQuestion.id,
                        selectedOptionIds: [selectedOption],
                      });
                      selectedOption = null;
                    }
                  }} disabled={!selectedOption} class="w-full">
                    Submit Answer
                  </Button>
                </div>
              {:else if currentQuestion.controlType === "multi-select"}
                <MultiSelectControl
                  options={currentQuestion.options}
                  selected={selectedOptions}
                  onToggle={(id) => {
                    if (selectedOptions.includes(id)) {
                      selectedOptions = selectedOptions.filter((o) => o !== id);
                    } else {
                      selectedOptions = [...selectedOptions, id];
                    }
                  }}
                />
                <div class="mt-4">
                  <Button onclick={() => {
                    if (selectedOptions.length > 0) {
                      wsClient.sendAction("submit-answer", {
                        questionId: currentQuestion.id,
                        selectedOptionIds: selectedOptions,
                      });
                      selectedOptions = [];
                    }
                  }} disabled={selectedOptions.length === 0} class="w-full">
                    Submit Answer
                  </Button>
                </div>
              {:else if currentQuestion.controlType === "text-input"}
                <TextInputControl
                  bind:value={textAnswer}
                  onSubmit={() => {
                    if (textAnswer.trim()) {
                      wsClient.sendAction("submit-answer", {
                        questionId: currentQuestion.id,
                        textAnswer: textAnswer.trim(),
                        selectedOptionIds: [],
                      });
                      textAnswer = "";
                    }
                  }}
                />
              {/if}
            </QuestionCard>
          {:else}
            <p class="text-white/60">Waiting for questions...</p>
          {/if}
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
        {#if roomMode === "quiz"}
          <h2 class="text-2xl font-bold text-white">Round Complete</h2>
          <Scoreboard entries={players.data.map((p) => ({
            name: p.userId,
            score: 0,
            correctCount: 0,
            totalCount: 0,
          }))} />
          {#if isAdmin}
            <Button onclick={() => wsClient.sendAction("next-round", {})} class="w-full" size="lg">
              Next Round
            </Button>
          {/if}
        {:else}
          <h2 class="text-2xl font-bold text-white">Round Complete</h2>
          <div class="grid gap-3 md:grid-cols-2">
            {#each roles.data as role}
              <RoleCard {role} isCurrentUser={role.createdTo === userId} />
            {/each}
          </div>
          {#if isAdmin}
            <Button onclick={() => wsClient.sendAction("next-round", {})} class="w-full" size="lg">
              Next Round
            </Button>
          {/if}
        {/if}

      {:else if currentStatus === "finished"}
        <h2 class="text-2xl font-bold text-white">Game Over</h2>
        <Scoreboard entries={players.data.map((p) => ({
          name: p.userId,
          score: 0,
          correctCount: 0,
          totalCount: 0,
        }))} />
        <Button href="/app/dashboard" class="w-full" size="lg">Back to Dashboard</Button>

      {:else}
        <p class="text-white/60">State: {currentStatus}</p>
      {/if}
    {/if}
  </div>
</div>
