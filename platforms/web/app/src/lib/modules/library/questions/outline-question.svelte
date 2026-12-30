<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import { Button } from "@partyround/ui/button";
  import { PackImage } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import type { OutlineQuestion } from "./question-outline";

  type Props = {
    question: OutlineQuestion;
    open: boolean;
    onToggle: () => void;
  };

  let { question, open, onToggle }: Props = $props();

  const isTyped = $derived(question.options.length === 0);
  const answerId = $derived(`answer-${question.id}`);

  function isCorrect(optionId: string) {
    return open && question.answer.correctOptionIds.includes(optionId);
  }
</script>

<article class="outline-question">
  <header class="outline-question__header">
    <span class="outline-question__number">{question.number}</span>
    <p class="outline-question__text">{question.text}</p>
    <span class="outline-question__points">
      {m.game_quiz_question_card_points({ points: question.points })}
    </span>
  </header>

  {#if question.image}
    <PackImage image={question.image} class="outline-question__image" />
  {/if}

  {#if isTyped}
    <p class="outline-question__typed">{m.library_questions_typed()}</p>
  {:else}
    <ul class="outline-question__options">
      {#each question.options as option (option.id)}
        <li class={["outline-question__option", { "is-correct": isCorrect(option.id) }]}>
          <span class="outline-question__marker" aria-hidden="true">
            {#if isCorrect(option.id)}<Check strokeWidth={2.5} />{/if}
          </span>
          <span>{option.label}</span>
        </li>
      {/each}
    </ul>
  {/if}

  {#if open}
    <div id={answerId} class="outline-question__answer">
      <p>
        <span class="outline-question__answer-label">
          {isTyped ? m.library_questions_accepted() : m.library_questions_answer()}
        </span>
        {question.answer.correct.join(", ")}
      </p>
      {#if question.answer.explanation}
        <p class="outline-question__explanation">{question.answer.explanation}</p>
      {/if}
    </div>
  {/if}

  <Button
    variant="secondary"
    size="sm"
    class="outline-question__toggle"
    aria-expanded={open}
    aria-controls={answerId}
    onclick={onToggle}
  >
    {open ? m.library_questions_hide_answer() : m.library_questions_show_answer()}
  </Button>
</article>

<style>
  .outline-question {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-4) var(--card-padding);
    border-top: 1px solid var(--color-border);
  }

  .outline-question__header {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: var(--space-3);
    align-items: baseline;
  }

  .outline-question__number {
    min-inline-size: 1.5em;
    color: var(--color-foreground-muted);
    font-variant-numeric: tabular-nums;
  }

  .outline-question__text {
    font-weight: var(--font-weight-medium);
    overflow-wrap: anywhere;
  }

  .outline-question__points {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  :global(.outline-question__image) {
    max-block-size: 12rem;
    inline-size: auto;
    max-inline-size: 100%;
    border-radius: var(--card-nested-radius);
  }

  .outline-question__options {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
    gap: var(--space-2);
    padding: 0;
    list-style: none;
  }

  .outline-question__option {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    min-block-size: var(--control-height-sm);
    padding: var(--space-1_5) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--control-radius);
    overflow-wrap: anywhere;
  }

  .outline-question__option.is-correct {
    border-color: var(--color-success);
    background: var(--color-success-soft);
  }

  .outline-question__marker {
    display: inline-flex;
    flex: none;
    inline-size: 1rem;
    color: var(--color-success);
  }

  .outline-question__marker :global(svg) {
    inline-size: 1rem;
    block-size: 1rem;
  }

  .outline-question__typed,
  .outline-question__explanation {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .outline-question__answer {
    display: grid;
    gap: var(--space-1);
  }

  .outline-question__answer-label {
    margin-inline-end: var(--space-1);
    color: var(--color-foreground-muted);
  }

  :global(.outline-question__toggle) {
    justify-self: start;
  }
</style>
