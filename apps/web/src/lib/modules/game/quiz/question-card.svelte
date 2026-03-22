<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import type { Snippet } from "svelte";

  interface Props {
    questionText: string;
    questionNumber: number;
    totalQuestions: number;
    difficulty: string;
    points?: number;
    children: Snippet;
  }

  let { questionText, questionNumber, totalQuestions, difficulty, points, children }: Props = $props();

  const difficultyColor: Record<string, string> = {
    easy: "text-green-400",
    medium: "text-yellow-400",
    hard: "text-red-400",
    mixed: "text-purple-400",
  };
</script>

<Card.Root class="max-w-2xl mx-auto">
  <Card.Header>
    <div class="flex justify-between items-center">
      <span class="text-sm text-white/40">Question {questionNumber}/{totalQuestions}</span>
      <div class="flex gap-2 items-center">
        <span class="text-sm {difficultyColor[difficulty] ?? 'text-white/40'}">{difficulty}</span>
        {#if points}
          <span class="text-sm text-white/40">{points} pts</span>
        {/if}
      </div>
    </div>
    <Card.Title class="text-xl">{questionText}</Card.Title>
  </Card.Header>
  <Card.Content>
    {@render children()}
  </Card.Content>
</Card.Root>
