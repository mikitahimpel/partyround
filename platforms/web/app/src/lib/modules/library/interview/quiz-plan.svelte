<script lang="ts">
  import { Check } from "@lucide/svelte";
  import type { QuizPackContent } from "@partyround/game-quiz";
  import { Badge } from "@partyround/ui/badge";
  import * as m from "$lib/paraglide/messages";

  type Props = { content: QuizPackContent };
  type Question = QuizPackContent["questions"][number];

  const isCorrect = (question: Question, optionId: string) =>
    question.correctAnswers.includes(optionId);

  let { content }: Props = $props();

  const DIFFICULTY_LABELS = {
    easy: m.library_quiz_difficulty_easy,
    medium: m.library_quiz_difficulty_medium,
    hard: m.library_quiz_difficulty_hard,
    mixed: m.library_quiz_difficulty_mixed,
  } as const;
</script>

<ol class="questions">
  {#each content.questions as question, index (question.id)}
    <li class="question">
      <div class="question__head">
        <span class="question__number">{index + 1}</span>
        <p class="question__text">{question.question}</p>
        <Badge>{DIFFICULTY_LABELS[question.difficulty]()}</Badge>
      </div>
      {#if question.controlType === "text-input"}
        <p class="question__typed">
          {m.library_plan_typed({ answers: question.correctAnswers.join(", ") })}
        </p>
      {:else}
        <ul class="question__options">
          {#each question.options as option (option.id)}
            <li class={["option", isCorrect(question, option.id) && "option--correct"]}>
              {#if isCorrect(question, option.id)}
                <Check aria-label={m.library_plan_correct()} />
              {/if}
              {option.label}
            </li>
          {/each}
        </ul>
      {/if}
      {#if question.explanation}
        <p class="question__explanation">{question.explanation}</p>
      {/if}
    </li>
  {/each}
</ol>

<style>
  .questions {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .question {
    display: grid;
    gap: var(--space-2);
    /* A fill on the plan's card, its text as far in as its corner's radius. */
    padding: var(--card-nested-radius);
    background: var(--color-fill);
    border-radius: var(--card-nested-radius);
  }

  .question__head {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: var(--space-2);
    align-items: baseline;
  }

  .question__number {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-variant-numeric: tabular-nums;
  }

  .question__text {
    margin: 0;
    font-weight: var(--font-weight-medium);
  }

  .question__options {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
    gap: var(--space-1_5);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .option {
    display: flex;
    gap: var(--space-1_5);
    align-items: center;
    padding: var(--space-1_5) var(--space-2);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    background: var(--color-fill);
    border-radius: var(--control-radius);
  }

  .option--correct {
    color: var(--color-foreground);
    background: var(--color-success-soft);
  }

  .option :global(svg) {
    flex-shrink: 0;
    width: var(--space-4);
    height: var(--space-4);
    color: var(--color-success);
  }

  .question__typed,
  .question__explanation {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }
</style>
