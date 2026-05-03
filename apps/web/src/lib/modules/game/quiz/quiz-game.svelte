<script lang="ts">
  import { getPlayersContext, getActionsContext } from "$lib/modules/game/core";
  import { useLiveQuery } from "@tanstack/svelte-db";
  import QuizConfigForm from "./quiz-config-form.svelte";
  import QuizPlayingPhase from "./quiz-playing-phase.svelte";
  import Scoreboard from "./scoreboard.svelte";
  import { Button } from "$lib/ui/components/button";

  type Props = {
    status: string;
    roomCode: string;
    isAdmin: boolean;
    questionIndex: number;
    totalQuestions: number;
    currentQuestion: any;
  };

  let { status, roomCode, isAdmin, questionIndex, totalQuestions, currentQuestion }: Props = $props();

  const { sendAction } = getActionsContext();
  const { collection: playersCollection } = getPlayersContext();
  const players = useLiveQuery((q) => q.from({ p: playersCollection }));
</script>

{#key status}
  <div class="animate-fade-in game-phase">
    {#if status === "planning"}
      <div class="game-phase-header">
        <div>
          <span class="public-kicker">Setup</span>
          <h2>Quiz Setup</h2>
          <p>Choose a theme and let the room fill with questions.</p>
        </div>
      </div>
      {#if isAdmin}
        <QuizConfigForm {roomCode} />
      {:else}
        <p class="app-loading-state">Waiting for the host to configure the quiz...</p>
      {/if}

    {:else if status === "playing"}
      <QuizPlayingPhase
        {currentQuestion}
        {questionIndex}
        {totalQuestions}
        onSubmitAnswer={(answer) => sendAction("submit-answer", answer)}
      />

    {:else if status === "round-ended"}
      <div class="game-phase-header">
        <div>
          <span class="public-kicker">Results</span>
          <h2>Round Complete</h2>
          <p>Check the board before the next question set begins.</p>
        </div>
      </div>
      <Scoreboard entries={players.data.map((p) => ({
        name: p.userId, score: 0, correctCount: 0, totalCount: 0,
      }))} />
      {#if isAdmin}
        <Button onclick={() => sendAction("next-round", {})} class="w-full" size="lg">
          Next Round
        </Button>
      {/if}
    {/if}
  </div>
{/key}
