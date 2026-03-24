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
  <div class="animate-fade-in space-y-6">
    {#if status === "planning"}
      <h2 class="text-2xl font-bold text-white">Quiz Setup</h2>
      {#if isAdmin}
        <QuizConfigForm {roomCode} />
      {:else}
        <p class="text-white/60 text-center">Waiting for the host to configure the quiz...</p>
      {/if}

    {:else if status === "playing"}
      <QuizPlayingPhase
        {currentQuestion}
        {questionIndex}
        {totalQuestions}
        onSubmitAnswer={(answer) => sendAction("submit-answer", answer)}
      />

    {:else if status === "round-ended"}
      <h2 class="text-2xl font-bold text-white">Round Complete</h2>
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
