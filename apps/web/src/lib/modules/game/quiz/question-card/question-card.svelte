<script lang="ts">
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
  let {
    questionText,
    questionNumber,
    totalQuestions,
    difficulty,
    points,
    children,
  }: Props = $props();

  const progress = $derived(
    totalQuestions > 0
      ? Math.min(100, Math.max(0, (questionNumber / totalQuestions) * 100))
      : 0,
  );

  function pad(n: number) {
    return n.toString().padStart(2, "0");
  }
</script>

<article
  class="question-card question-card--{difficulty}"
  style={`--question-progress: ${progress}%`}
>
  <header class="question-card__hero">
    <div class="question-card__hero-meta">
      <span class="question-card__index">
        Q<strong>{pad(questionNumber)}</strong>
        <span class="question-card__index-sep">/</span>
        <span class="question-card__index-total">{pad(totalQuestions)}</span>
      </span>
      <span class="question-card__chips">
        <span class="question-card__chip question-card__chip--difficulty">
          {difficulty}
        </span>
        {#if points}
          <span class="question-card__chip question-card__chip--points">
            {m.game_quiz_question_card_points({ points })}
          </span>
        {/if}
      </span>
    </div>

    <h1 class="question-card__title">{questionText}</h1>

    <div class="question-card__meter" aria-hidden="true">
      <span></span>
    </div>
  </header>

  <div class="question-card__body">
    {@render children()}
  </div>
</article>

<style>
  .question-card {
    display: grid;
    gap: 1rem;
    min-width: 0;
  }

  .question-card__hero {
    position: relative;
    display: grid;
    gap: 1.15rem;
    padding: clamp(1.1rem, 2.6vw, 1.6rem);
    color: #fff;
    background:
      radial-gradient(circle at 86% 18%, rgba(84, 224, 212, 0.18), transparent 16rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: var(--radius);
    box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
    overflow: hidden;
  }

  .question-card__hero-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    min-width: 0;
    flex-wrap: wrap;
  }

  .question-card__index {
    display: inline-flex;
    align-items: baseline;
    gap: 0.32rem;
    color: rgba(255, 255, 255, 0.72);
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
  }

  .question-card__index strong {
    color: #fff;
    font-weight: 680;
  }

  .question-card__index-sep {
    margin: 0 0.06em;
    color: rgba(255, 255, 255, 0.34);
    font-weight: 500;
  }

  .question-card__index-total {
    color: rgba(255, 255, 255, 0.5);
  }

  .question-card__chips {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .question-card__chip {
    display: inline-flex;
    align-items: center;
    min-height: 1.55rem;
    padding-inline: 0.6rem;
    color: rgba(255, 255, 255, 0.72);
    font-size: 0.7rem;
    font-weight: 780;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 999px;
  }

  .question-card__chip--difficulty {
    color: rgba(245, 215, 92, 0.95);
    background: rgba(245, 215, 92, 0.12);
    border-color: rgba(245, 215, 92, 0.24);
  }

  .question-card--medium .question-card__chip--difficulty {
    color: rgba(255, 154, 75, 0.95);
    background: rgba(255, 154, 75, 0.14);
    border-color: rgba(255, 154, 75, 0.26);
  }

  .question-card--hard .question-card__chip--difficulty {
    color: rgba(255, 107, 76, 0.98);
    background: rgba(255, 107, 76, 0.16);
    border-color: rgba(255, 107, 76, 0.28);
  }

  .question-card__chip--points {
    font-variant-numeric: tabular-nums;
  }

  .question-card__title {
    margin: 0;
    max-width: 14ch;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.95rem, 5.4vw, 2.45rem);
    font-weight: 680;
    line-height: 1;
    letter-spacing: 0;
    text-wrap: balance;
  }

  @media (min-width: 1024px) {
    .question-card__hero {
      padding: 2.2rem 2.4rem 2rem;
    }

    .question-card__title {
      font-size: clamp(2.6rem, 4.8vw, 3.4rem);
      line-height: 1.02;
      max-width: 16ch;
    }
  }

  .question-card__meter {
    position: relative;
    overflow: hidden;
    height: 0.32rem;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 999px;
  }

  .question-card__meter span {
    position: absolute;
    inset: 0 auto 0 0;
    width: var(--question-progress, 0%);
    background: #54e0d4;
    border-radius: inherit;
  }

  .question-card__body {
    display: grid;
    gap: 1rem;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .question-card {
      gap: 1.2rem;
    }

    .question-card__body {
      gap: 1.2rem;
    }
  }
</style>
