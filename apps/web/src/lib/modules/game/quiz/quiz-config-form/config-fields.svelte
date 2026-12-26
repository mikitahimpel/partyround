<script lang="ts">
  import { Alert } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import * as Card from "@partyround/ui/card";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import * as m from "$lib/paraglide/messages";
  import { difficultyLabel } from "../question-card/quiz-difficulty";
  import {
    MAX_QUESTIONS,
    MIN_QUESTIONS,
    QUIZ_CATEGORIES,
    QUIZ_DIFFICULTIES,
    type QuizCategory,
    type QuizDifficulty,
  } from "./quiz-config-options";

  type Props = {
    primaryTheme: string;
    category: QuizCategory;
    difficulty: QuizDifficulty;
    questionCount: number;
    isRunning: boolean;
    failed: boolean;
    onSubmit: () => void;
  };
  let {
    primaryTheme = $bindable(),
    category = $bindable(),
    difficulty = $bindable(),
    questionCount = $bindable(),
    isRunning,
    failed,
    onSubmit,
  }: Props = $props();

  const difficultyOptions = QUIZ_DIFFICULTIES.map((value) => ({
    value,
    label: difficultyLabel(value),
  }));

  function chooseDifficulty(value: string) {
    const match = QUIZ_DIFFICULTIES.find((option) => option === value);
    if (match) difficulty = match;
  }
</script>

<Card.Root class="config-fields">
  <Card.Header>
    <Card.Title>{m.game_quiz_chat_tab_form()}</Card.Title>
    <Card.Description>{m.game_quiz_config_description()}</Card.Description>
  </Card.Header>
  <Card.Content>
    <form
      class="config-fields__form"
      onsubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div class="config-fields__field">
        <Label for="primaryTheme">{m.game_quiz_config_theme_label()}</Label>
        <Input
          id="primaryTheme"
          bind:value={primaryTheme}
          placeholder={m.game_quiz_config_theme_placeholder()}
          required
        />
      </div>

      <div class="config-fields__row">
        <div class="config-fields__field">
          <Label for="category">{m.game_quiz_config_category_label()}</Label>
          <select id="category" bind:value={category} class="config-fields__select">
            {#each QUIZ_CATEGORIES as option (option)}
              <option value={option}>{option}</option>
            {/each}
          </select>
        </div>
        <div class="config-fields__field">
          <Label for="questionCount">{m.game_quiz_config_question_count_label()}</Label>
          <Input
            id="questionCount"
            type="number"
            bind:value={questionCount}
            min={MIN_QUESTIONS}
            max={MAX_QUESTIONS}
          />
        </div>
      </div>

      <div class="config-fields__field">
        <span class="config-fields__label">{m.game_quiz_config_difficulty_label()}</span>
        <SegmentedControl
          options={difficultyOptions}
          value={difficulty}
          label={m.game_quiz_config_difficulty_label()}
          class="config-fields__difficulty"
          onValueChange={chooseDifficulty}
        />
      </div>

      {#if failed}
        <Alert variant="error">{m.game_quiz_config_error()}</Alert>
      {/if}

      <Button
        type="submit"
        size="lg"
        disabled={isRunning || !primaryTheme.trim()}
        class="config-fields__submit"
      >
        {isRunning ? m.game_quiz_config_submit_loading() : m.game_quiz_config_submit()}
      </Button>
    </form>
  </Card.Content>
</Card.Root>

<style>
  /* The kit's CardDescription is a <p> and the app has no paragraph margin reset. */
  :global(.config-fields [data-slot="card-description"]) {
    margin: 0;
  }

  :global(.config-fields.card) {
    box-shadow: var(--shadow-xs);
  }

  .config-fields__form {
    display: grid;
    gap: var(--space-4);
  }

  .config-fields__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 9.5rem;
    gap: var(--space-3);
  }

  .config-fields__field {
    display: grid;
    gap: var(--space-1_5);
    min-width: 0;
  }

  .config-fields__label {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
  }

  .config-fields__select {
    width: 100%;
    height: var(--space-9);
    padding: 0 var(--space-3);
    color: var(--color-foreground);
    font: inherit;
    font-size: var(--text-body);
    text-transform: capitalize;
    background: var(--color-fill);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    outline: none;
    cursor: pointer;
    transition: border-color var(--duration-fast) ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .config-fields__select:hover {
      border-color: var(--color-border-strong);
    }
  }

  .config-fields__select:focus-visible {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px var(--color-accent-soft);
  }

  .config-fields__form :global(.config-fields__difficulty) {
    display: grid;
    width: 100%;
  }

  .config-fields__form :global(.config-fields__submit) {
    width: 100%;
    margin-top: var(--space-1);
  }

  /* On phones the mode switch above already names this card. */
  @media (max-width: 1023px) {
    :global(.config-fields [data-slot="card-title"]) {
      display: none;
    }
  }

  @media (pointer: coarse) {
    .config-fields__select,
    .config-fields__form :global(.config-fields__difficulty) {
      height: var(--space-11);
    }
  }
</style>
