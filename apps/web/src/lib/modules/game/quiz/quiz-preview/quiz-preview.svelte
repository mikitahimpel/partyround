<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import { Button } from "@partyround/ui/button";
  import * as Card from "@partyround/ui/card";
  import type { QuizQuestion } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    questions: ReadonlyArray<QuizQuestion>;
    isRegenerating?: boolean;
    onAccept: () => void;
    onRegenerate: () => void;
  };

  let { questions, isRegenerating = false, onAccept, onRegenerate }: Props = $props();

  function isCorrect(question: QuizQuestion, optionId: string) {
    return question.correctAnswers.includes(optionId);
  }
</script>

<Card.Root class="quiz-preview">
  <Card.Header>
    <Card.Title>{m.game_quiz_preview_title()}</Card.Title>
    <Card.Description>
      {m.game_quiz_preview_description({ count: questions.length })}
    </Card.Description>
  </Card.Header>
  <ol class="quiz-preview__list">
    {#each questions as question, index (question.id)}
      <li class="quiz-preview__item">
        <span class="quiz-preview__index">{index + 1}</span>
        <div class="quiz-preview__content">
          <p class="quiz-preview__question">{question.question}</p>
          {#if question.controlType === "text-input"}
            <p class="quiz-preview__answer">
              <span>{m.game_quiz_preview_correct_label()}</span>
              {question.correctAnswers.join(", ") || "—"}
            </p>
          {:else}
            <ul class="quiz-preview__options">
              {#each question.options as option (option.id)}
                <li
                  class={["quiz-preview__option", { "is-correct": isCorrect(question, option.id) }]}
                >
                  <span class="quiz-preview__marker" aria-hidden="true">
                    {#if isCorrect(question, option.id)}<Check strokeWidth={2.5} />{/if}
                  </span>
                  <span>{option.label}</span>
                </li>
              {/each}
            </ul>
          {/if}
          {#if question.explanation}
            <p class="quiz-preview__explanation">{question.explanation}</p>
          {/if}
        </div>
      </li>
    {/each}
  </ol>
  <Card.Footer class="quiz-preview__actions">
    <Button variant="outline" size="lg" onclick={onRegenerate} disabled={isRegenerating}>
      {isRegenerating ? m.game_quiz_preview_regenerate_loading() : m.game_quiz_preview_regenerate()}
    </Button>
    <Button size="lg" onclick={onAccept} disabled={isRegenerating}>
      {m.game_quiz_preview_accept()}
    </Button>
  </Card.Footer>
</Card.Root>

<style>
  /* The kit's CardDescription is a <p> and the app has no paragraph margin reset. */
  :global(.quiz-preview [data-slot="card-description"]) {
    margin: 0;
  }

  :global(.quiz-preview.card) {
    box-shadow: var(--shadow-xs);
  }

  .quiz-preview__list {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
    border-block: 1px solid var(--color-border);
  }

  .quiz-preview__item {
    display: grid;
    grid-template-columns: var(--space-6) minmax(0, 1fr);
    gap: var(--space-2);
    padding: var(--space-4) var(--space-5);
  }

  .quiz-preview__item + .quiz-preview__item {
    border-top: 1px solid var(--color-border);
  }

  .quiz-preview__index {
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
    font-variant-numeric: tabular-nums;
  }

  .quiz-preview__content {
    display: grid;
    gap: var(--space-2);
    min-width: 0;
  }

  .quiz-preview__question {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-body--line-height);
  }

  .quiz-preview__options {
    display: grid;
    gap: var(--space-0_5);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .quiz-preview__option {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .quiz-preview__option.is-correct {
    color: var(--color-success);
    font-weight: var(--font-weight-medium);
  }

  .quiz-preview__marker {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: var(--space-4);
    height: var(--space-4);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-full);
  }

  .is-correct .quiz-preview__marker {
    color: var(--color-success);
    background: var(--color-success-soft);
    border-color: transparent;
  }

  .quiz-preview__marker :global(svg) {
    width: var(--space-2_5);
    height: var(--space-2_5);
  }

  .quiz-preview__answer {
    margin: 0;
    color: var(--color-success);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .quiz-preview__answer span {
    margin-right: var(--space-1);
    font-weight: var(--font-weight-semibold);
  }

  .quiz-preview__explanation {
    margin: 0;
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
  }

  :global(.quiz-preview .quiz-preview__actions) {
    justify-content: flex-end;
    gap: var(--space-2);
  }

  @media (max-width: 639px) {
    :global(.quiz-preview .quiz-preview__actions) {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }
  }
</style>
