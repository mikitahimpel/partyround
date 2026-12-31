<script lang="ts">
  import Eye from "@lucide/svelte/icons/eye";
  import EyeOff from "@lucide/svelte/icons/eye-off";
  import { Button } from "@partyround/ui/button";
  import { PackImage } from "$lib/modules/game/core";
  import { AnswerOptionButton } from "$lib/modules/game/quiz";
  import * as m from "$lib/paraglide/messages";
  import { answerPairing } from "./answer-pairing";
  import type { OutlineQuestion } from "./question-outline";

  type Props = {
    question: OutlineQuestion;
    open: boolean;
    onToggle: () => void;
  };

  let { question, open, onToggle }: Props = $props();

  const isTyped = $derived(question.options.length === 0);
  // Two by two while every option's words fit half a row, one per line otherwise: the row
  // measures itself (answerPairing), so a word never breaks in the middle.
  let paired = $state(true);
  const answerId = $derived(`answer-${question.id}`);
  const toggleLabel = $derived(
    open ? m.library_questions_hide_answer() : m.library_questions_show_answer(),
  );

  function revealOf(optionId: string) {
    if (!open) return null;
    return question.answer.correctOptionIds.includes(optionId) ? "correct" : null;
  }
</script>

<!-- One question as one group: its number and text as the title, the points quiet on that line,
     the options as the game shows them. Opening the answer lights the right option in place; a
     typed question names what it accepts instead. -->
<article class="outline-question" id={answerId}>
  <header class="outline-question__header">
    <span class="outline-question__number">{question.number}</span>
    <p class="outline-question__text">{question.text}</p>
    <span class="outline-question__points">
      {m.game_quiz_question_card_points({ points: question.points })}
    </span>
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={toggleLabel}
      title={toggleLabel}
      aria-pressed={open}
      onclick={onToggle}
    >
      {#if open}<EyeOff />{:else}<Eye />{/if}
    </Button>
  </header>

  {#if question.image}
    <PackImage image={question.image} class="outline-question__image" />
  {/if}

  {#if isTyped}
    <p class="outline-question__typed">
      {#if open}
        {m.library_questions_accepted()} <strong>{question.answer.correct.join(", ")}</strong>
      {:else}
        {m.library_questions_typed()}
      {/if}
    </p>
  {:else}
    <div
      class={["outline-question__options", paired && "is-paired"]}
      {@attach answerPairing((fits) => (paired = fits))}
    >
      {#each question.options as option, index (option.id)}
        <AnswerOptionButton
          selected={false}
          onclick={onToggle}
          keyLabel={String.fromCharCode(65 + index)}
          label={option.label}
          image={option.image}
          reveal={revealOf(option.id)}
          ariaPressed={open}
        />
      {/each}
    </div>
  {/if}

  {#if open && question.answer.explanation}
    <p class="outline-question__explanation">{question.answer.explanation}</p>
  {/if}
</article>

<style>
  .outline-question {
    display: grid;
    gap: var(--space-3);
    min-width: 0;
  }

  .outline-question__header {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    gap: var(--space-2) var(--space-3);
    align-items: center;
  }

  .outline-question__number {
    min-inline-size: 1.5em;
    color: var(--color-foreground-muted);
    font-variant-numeric: tabular-nums;
  }

  .outline-question__text {
    margin: 0;
    font-weight: var(--font-weight-semibold);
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

  /* Two by two, as on a phone in the game; one column when the sheet is narrow. */
  .outline-question__options {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }

  .outline-question__options:not(.is-paired) {
    grid-template-columns: minmax(0, 1fr);
  }

  /* Nothing here is picked, so the tiles drop the game's selection ring; the right answer
     keeps its check once shown. */
  .outline-question__options :global(.answer-option:not(.is-reveal-correct) .answer-option__mark) {
    display: none;
  }

  .outline-question__typed,
  .outline-question__explanation {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  .outline-question__typed strong {
    color: var(--color-foreground);
  }
</style>
