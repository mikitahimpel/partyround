<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ImageRef } from "@partyround/schema";
  import { Badge } from "@partyround/ui/badge";
  import PackImage from "../../core/pack-image/pack-image.svelte";
  import * as m from "$lib/paraglide/messages";
  import { difficultyLabel, difficultyVariant } from "./quiz-difficulty";

  type Props = {
    questionText: string;
    questionNumber: number;
    totalQuestions: number;
    difficulty: string;
    /** The theme a board question was picked from. */
    category?: string;
    points?: number;
    image?: ImageRef;
    /** Live status under the question, such as how many players have answered. */
    status?: Snippet;
    /** The bottom of the card, where the primary action lives. */
    footer?: Snippet;
    children: Snippet;
  };
  let {
    questionText,
    questionNumber,
    totalQuestions,
    difficulty,
    category,
    points,
    image,
    status,
    footer,
    children,
  }: Props = $props();
</script>

<article class="question-card">
  <header class="question-card__head">
    <div class="question-card__meta">
      <span class="question-card__index">
        {m.game_quiz_question_card_progress({ number: questionNumber, total: totalQuestions })}
      </span>
      <span class="question-card__badges">
        {#if category}
          <Badge variant="outline">{category}</Badge>
        {/if}
        <Badge variant={difficultyVariant(difficulty)}>{difficultyLabel(difficulty)}</Badge>
        {#if points}
          <Badge variant="outline">{m.game_quiz_question_card_points({ points })}</Badge>
        {/if}
      </span>
    </div>

    <h2 class="question-card__title">{questionText}</h2>

    {#if image}
      <div class="question-card__picture">
        <PackImage {image} fallbackAlt={questionText} />
      </div>
    {/if}

    {#if status}
      {@render status()}
    {/if}
  </header>

  <div class="question-card__body">
    {@render children()}
  </div>

  {#if footer}
    <footer class="question-card__footer">
      {@render footer()}
    </footer>
  {/if}
</article>

<style>
  .question-card__picture {
    overflow: hidden;
    max-height: 16rem;
    border-radius: var(--card-nested-radius);
    aspect-ratio: 4 / 3;
  }

  .question-card__picture:empty {
    display: none;
  }

  .question-card {
    display: grid;
    min-width: 0;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }

  .question-card__head {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-5) var(--space-4) var(--space-4);
  }

  .question-card__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .question-card__index {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
    font-variant-numeric: tabular-nums;
  }

  .question-card__badges {
    display: inline-flex;
    gap: var(--space-1_5);
  }

  .question-card__title {
    max-width: 34ch;
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
    letter-spacing: var(--text-title-1--letter-spacing);
    text-wrap: pretty;
    overflow-wrap: anywhere;
  }

  .question-card__body {
    display: grid;
    gap: var(--space-3);
    min-width: 0;
    padding: 0 var(--space-4) var(--space-4);
  }

  .question-card__footer {
    padding: var(--space-3) var(--space-4);
    border-top: 1px solid var(--color-border);
  }

  @media (min-width: 1024px) {
    .question-card__head {
      gap: var(--space-5);
      padding: var(--space-6) var(--space-6) var(--space-5);
    }

    .question-card__title {
      font-size: var(--text-display);
      font-weight: var(--text-display--font-weight);
      line-height: var(--text-display--line-height);
      letter-spacing: var(--text-display--letter-spacing);
    }

    .question-card__body {
      padding: 0 var(--space-6) var(--space-6);
    }

    .question-card__footer {
      padding: var(--space-4) var(--space-6);
    }
  }
</style>
