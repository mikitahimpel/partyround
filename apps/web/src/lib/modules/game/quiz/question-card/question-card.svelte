<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import type { Snippet } from "svelte";

  type Props = {
    questionText: string;
    questionNumber: number;
    totalQuestions: number;
    difficulty: string;
    points?: number;
    children: Snippet;
  };
  let { questionText, questionNumber, totalQuestions, difficulty, points, children }: Props = $props();

  const difficultyColor: Record<string, string> = {
    easy: "text-emerald-600",
    medium: "text-amber-600",
    hard: "text-red-600",
    mixed: "text-violet-600",
  };
</script>

<Card.Root class="question-card mx-auto max-w-2xl">
  <Card.Header>
    <div class="flex items-center justify-between">
      <span class="text-sm font-semibold text-neutral-500">Question {questionNumber}/{totalQuestions}</span>
      <div class="flex gap-2 items-center">
        <span class="text-sm font-semibold {difficultyColor[difficulty] ?? 'text-neutral-500'}">{difficulty}</span>
        {#if points}
          <span class="text-sm font-semibold text-neutral-500">{points} pts</span>
        {/if}
      </div>
    </div>
    <Card.Title class="text-xl">{questionText}</Card.Title>
  </Card.Header>
  <Card.Content>
    {@render children()}
  </Card.Content>
</Card.Root>
