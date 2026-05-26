<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import * as Card from "$lib/ui/components/card";
  import { GameCommandRow, GameFormCard } from "$lib/modules/game/core";
  import type { QuizQuestion } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    questions: ReadonlyArray<QuizQuestion>;
    isRegenerating?: boolean;
    onAccept: () => void;
    onRegenerate: () => void;
  };

  let { questions, isRegenerating = false, onAccept, onRegenerate }: Props = $props();
</script>

<GameFormCard>
  <Card.Header>
    <Card.Title>{m.game_quiz_preview_title()}</Card.Title>
    <Card.Description>
      {m.game_quiz_preview_description({ count: questions.length })}
    </Card.Description>
  </Card.Header>
  <Card.Content>
    <ol class="quiz-preview-list">
      {#each questions as question, index (question.id)}
        {@const correctIds = new Set(question.correctAnswers)}
        <li class="quiz-preview-item">
          <div class="quiz-preview-item__head">
            <span class="quiz-preview-item__index">{index + 1}</span>
            <p class="quiz-preview-item__question">{question.question}</p>
          </div>
          {#if question.controlType === "text-input"}
            <p class="quiz-preview-item__answer">
              <span class="quiz-preview-item__answer-label">
                {m.game_quiz_preview_correct_label()}
              </span>
              {question.correctAnswers.join(", ") || "—"}
            </p>
          {:else}
            <ul class="quiz-preview-options">
              {#each question.options as option (option.id)}
                {@const isCorrect = correctIds.has(option.id)}
                <li
                  class="quiz-preview-option"
                  class:quiz-preview-option--correct={isCorrect}
                >
                  <span class="quiz-preview-option__marker" aria-hidden="true">
                    {isCorrect ? "✓" : ""}
                  </span>
                  <span>{option.label}</span>
                </li>
              {/each}
            </ul>
          {/if}
          {#if question.explanation}
            <p class="quiz-preview-item__explanation">{question.explanation}</p>
          {/if}
        </li>
      {/each}
    </ol>

    <GameCommandRow class="quiz-preview-actions">
      <Button
        variant="outline"
        onclick={onRegenerate}
        disabled={isRegenerating}
      >
        {isRegenerating
          ? m.game_quiz_preview_regenerate_loading()
          : m.game_quiz_preview_regenerate()}
      </Button>
      <Button onclick={onAccept} disabled={isRegenerating} size="lg">
        {m.game_quiz_preview_accept()}
      </Button>
    </GameCommandRow>
  </Card.Content>
</GameFormCard>

<style>
  .quiz-preview-list {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .quiz-preview-item {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 1rem;
    border-radius: var(--radius);
    background: rgba(16, 16, 20, 0.035);
    border: 1px solid rgba(16, 16, 20, 0.08);
  }

  .quiz-preview-item__head {
    display: flex;
    gap: 0.75rem;
    align-items: baseline;
  }

  .quiz-preview-item__index {
    flex-shrink: 0;
    font-weight: 720;
    color: rgba(16, 16, 20, 0.46);
    min-width: 1.5rem;
    font-variant-numeric: tabular-nums;
  }

  .quiz-preview-item__question {
    margin: 0;
    color: #101014;
    font-weight: 600;
  }

  .quiz-preview-options {
    list-style: none;
    margin: 0;
    padding: 0 0 0 2.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .quiz-preview-option {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.375rem 0.625rem;
    border-radius: 0.5rem;
    color: rgba(16, 16, 20, 0.6);
    font-size: 0.95em;
  }

  .quiz-preview-option--correct {
    background: rgba(16, 185, 129, 0.13);
    color: #047857;
    font-weight: 600;
  }

  .quiz-preview-option__marker {
    width: 1rem;
    text-align: center;
    font-weight: 700;
  }

  .quiz-preview-item__answer {
    margin: 0 0 0 2.25rem;
    padding: 0.5rem 0.625rem;
    border-radius: 0.5rem;
    background: rgba(16, 185, 129, 0.13);
    color: #047857;
  }

  .quiz-preview-item__answer-label {
    font-weight: 700;
    margin-right: 0.5rem;
  }

  .quiz-preview-item__explanation {
    margin: 0 0 0 2.25rem;
    font-size: 0.85em;
    color: rgba(16, 16, 20, 0.5);
    font-style: italic;
  }

  :global(.quiz-preview-actions) {
    margin-top: 1.5rem;
    justify-content: flex-end;
    gap: 0.75rem;
  }
</style>
