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

  const progress = $derived(
    totalQuestions > 0 ? Math.min(100, Math.max(0, (questionNumber / totalQuestions) * 100)) : 0,
  );
</script>

<Card.Root
  class="question-card question-card--{difficulty} mx-auto max-w-2xl"
  style={`--question-progress: ${progress}%`}
>
  <div class="question-card__art" aria-hidden="true">
    <img src="/images/props/timer-puck.png" alt="" />
  </div>
  <Card.Header>
    <div class="question-card__topline">
      <span class="question-card__progress-label">Question {questionNumber}/{totalQuestions}</span>
      <div class="question-card__pills">
        <span class="question-card__difficulty">{difficulty}</span>
        {#if points}
          <span class="question-card__points">{points} pts</span>
        {/if}
      </div>
    </div>
    <div class="question-card__meter" aria-hidden="true">
      <span></span>
    </div>
    <Card.Title class="question-card__title">{questionText}</Card.Title>
  </Card.Header>
  <Card.Content>
    {@render children()}
  </Card.Content>
</Card.Root>
