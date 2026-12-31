<script lang="ts">
  import { Alert } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Section } from "@partyround/ui/section";
  import { Select } from "@partyround/ui/select";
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
  import { categoryLabel } from "./quiz-category";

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

<Section
  title={m.game_quiz_chat_tab_form()}
  description={m.game_quiz_config_description()}
  class="config-fields"
>
  <form
    class="config-fields__form"
    onsubmit={(event) => {
      event.preventDefault();
      onSubmit();
    }}
  >
    <Field id="primaryTheme" label={m.game_quiz_config_theme_label()}>
      {#snippet children(attributes)}
        <Input
          {...attributes}
          bind:value={primaryTheme}
          placeholder={m.game_quiz_config_theme_placeholder()}
          required
        />
      {/snippet}
    </Field>

    <div class="config-fields__row">
      <Field id="category" label={m.game_quiz_config_category_label()}>
        {#snippet children(attributes)}
          <Select {...attributes} bind:value={category}>
            {#each QUIZ_CATEGORIES as option (option)}
              <option value={option}>{categoryLabel(option)}</option>
            {/each}
          </Select>
        {/snippet}
      </Field>
      <Field id="questionCount" label={m.game_quiz_config_question_count_label()}>
        {#snippet children(attributes)}
          <Input
            {...attributes}
            type="number"
            bind:value={questionCount}
            min={MIN_QUESTIONS}
            max={MAX_QUESTIONS}
          />
        {/snippet}
      </Field>
    </div>

    <Field id="difficulty" kind="group" label={m.game_quiz_config_difficulty_label()}>
      {#snippet children()}
        <SegmentedControl
          options={difficultyOptions}
          value={difficulty}
          width="fill"
          label={m.game_quiz_config_difficulty_label()}
          onValueChange={chooseDifficulty}
        />
      {/snippet}
    </Field>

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
</Section>

<style>
  .config-fields__form {
    display: grid;
    gap: var(--form-gap);
  }

  .config-fields__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 9.5rem;
    gap: var(--space-3);
  }

  .config-fields__form :global(.config-fields__submit) {
    width: 100%;
  }

  /* On a phone the category takes the row: beside the count, a long category name («Общие
     знания») was clipped mid-word. The four difficulty words keep their segments by trading
     the segments' side padding for room, since equal segments can't grow to their words. */
  @media (max-width: 479px) {
    .config-fields__row {
      grid-template-columns: minmax(0, 1fr);
    }

    .config-fields__form :global(.segmented__item) {
      padding-inline: var(--space-1);
    }
  }

  /* On phones the mode switch above already names this card. */
  @media (max-width: 1023px) {
    :global(.config-fields > .section__header) {
      display: none;
    }
  }
</style>
