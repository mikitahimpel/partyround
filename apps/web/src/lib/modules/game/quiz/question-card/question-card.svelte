<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import type { Snippet } from "svelte";
  import * as m from "$lib/paraglide/messages";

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
  class="question-card question-card--{difficulty} question-card__shell"
  style={`--question-progress: ${progress}%`}
>
  <div class="question-card__art" aria-hidden="true">
    <img src="/images/props/timer-puck.png" alt="" />
  </div>
  <Card.Header>
    <div class="question-card__topline">
      <span class="question-card__progress-label">{m.game_quiz_question_card_progress({ number: questionNumber, total: totalQuestions })}</span>
      <div class="question-card__pills">
        <span class="question-card__difficulty">{difficulty}</span>
        {#if points}
          <span class="question-card__points">{m.game_quiz_question_card_points({ points })}</span>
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

<style>
  :global(.question-card) {
    position: relative;
    width: min(100%, 44rem);
    gap: 0;
    overflow: hidden;
    padding-block: 0;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.82), rgba(255, 255, 255, 0.64)),
      rgba(255, 255, 255, 0.72);
    border-radius: var(--radius);
    box-shadow:
      0 18px 46px rgba(16, 16, 20, 0.075),
      inset 0 1px 0 rgba(255, 255, 255, 0.74);
  }

  :global(.question-card [data-slot="card-header"]),
  :global(.question-card [data-slot="card-content"]) {
    position: relative;
    z-index: 1;
  }

  :global(.question-card [data-slot="card-header"]) {
    padding: 1rem 1rem 0.72rem;
  }

  :global(.question-card [data-slot="card-content"]) {
    padding: 0 1rem 1rem;
  }

  :global(.question-card__shell) {
    margin-left: auto;
    margin-right: auto;
    max-width: 42rem;
  }

  .question-card__art {
    position: absolute;
    top: -1.5rem;
    right: -1.25rem;
    z-index: 0;
    width: 8.5rem;
    height: 8.5rem;
    pointer-events: none;
    opacity: 0.18;
  }

  .question-card__art img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    filter: drop-shadow(0 16px 24px rgba(16, 16, 20, 0.16));
    transform: rotate(9deg);
  }

  .question-card__topline,
  .question-card__pills {
    display: flex;
    align-items: center;
    gap: 0.56rem;
  }

  .question-card__topline {
    justify-content: space-between;
    min-width: 0;
  }

  .question-card__progress-label,
  .question-card__difficulty,
  .question-card__points {
    font-size: 0.66rem;
    font-weight: 790;
    line-height: 1;
    text-transform: uppercase;
    letter-spacing: 0;
  }

  .question-card__progress-label {
    color: rgba(16, 16, 20, 0.52);
  }

  .question-card__pills {
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .question-card__difficulty,
  .question-card__points {
    display: inline-flex;
    align-items: center;
    min-height: 1.55rem;
    padding-inline: 0.52rem;
    border-radius: 999px;
  }

  .question-card__difficulty {
    color: #0f766e;
    background: rgba(20, 184, 166, 0.12);
  }

  :global(.question-card--medium) .question-card__difficulty {
    color: #92400e;
    background: rgba(245, 158, 11, 0.14);
  }

  :global(.question-card--hard) .question-card__difficulty {
    color: #b42318;
    background: rgba(239, 68, 68, 0.13);
  }

  :global(.question-card--mixed) .question-card__difficulty {
    color: #6d28d9;
    background: rgba(122, 92, 255, 0.13);
  }

  .question-card__points {
    color: rgba(16, 16, 20, 0.56);
    background: rgba(16, 16, 20, 0.055);
  }

  .question-card__meter {
    position: relative;
    overflow: hidden;
    height: 0.42rem;
    background: rgba(16, 16, 20, 0.07);
    border-radius: 999px;
    margin-top: 0.68rem;
  }

  .question-card__meter span {
    position: absolute;
    inset: 0 auto 0 0;
    width: var(--question-progress, 0%);
    background: #23b7d2;
    border-radius: inherit;
    box-shadow: 0 0 18px rgba(35, 183, 210, 0.24);
  }

  :global(.question-card__title) {
    margin-top: 1rem;
    max-width: 35rem;
    font-size: clamp(1.45rem, 3.6vw, 2.15rem);
    line-height: 1.04;
  }

  @media (max-width: 640px) {
    .question-card__art {
      right: -2.2rem;
      opacity: 0.11;
    }

    .question-card__topline {
      align-items: flex-start;
      flex-direction: column;
    }

    .question-card__pills {
      justify-content: flex-start;
    }
  }
</style>
