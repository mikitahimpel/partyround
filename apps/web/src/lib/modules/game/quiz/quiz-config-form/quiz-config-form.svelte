<script lang="ts">
  import { createMutation } from "@tanstack/svelte-query";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import * as Card from "$lib/ui/components/card";
  import { getApiClient } from "$lib/core";
  import type { QuizConfig, QuizQuestion, QuizTeamMode } from "@partyround/schema";
  import QuizPreview from "../quiz-preview/quiz-preview.svelte";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    roomCode: string;
    teamMode?: QuizTeamMode;
    onGenerated?: (questions: ReadonlyArray<QuizQuestion>) => void;
  };

  let { roomCode, teamMode = "ffa", onGenerated }: Props = $props();

  const apiClient = getApiClient();

  const categories = [
    "geography",
    "history",
    "science",
    "nature",
    "sports",
    "entertainment",
    "art",
    "literature",
    "music",
    "technology",
    "economy",
    "politics",
    "persons",
    "food",
    "languages",
    "general",
  ] as const;

  const difficulties = ["easy", "medium", "hard", "mixed"] as const;

  let primaryTheme = $state("");
  let category = $state<(typeof categories)[number]>("general");
  let difficulty = $state<(typeof difficulties)[number]>("medium");
  let questionCount = $state(10);
  let previewQuestions = $state<ReadonlyArray<QuizQuestion> | null>(null);

  function buildConfig(): QuizConfig {
    return {
      primaryTheme: primaryTheme.trim(),
      category,
      difficulty,
      teamMode,
      questionCount,
    };
  }

  const mutation = createMutation(() => ({
    mutationFn: async (config: QuizConfig) => {
      return apiClient.post<{ questions: ReadonlyArray<QuizQuestion> }>(
        `/rooms/${roomCode}/generate-quiz`,
        { config },
      );
    },
    onSuccess: (data) => {
      previewQuestions = data.questions;
    },
  }));

  function handleSubmit() {
    if (!primaryTheme.trim()) return;
    mutation.mutate(buildConfig());
  }

  function handleAccept() {
    if (!previewQuestions) return;
    onGenerated?.(previewQuestions);
  }

  function handleRegenerate() {
    mutation.mutate(buildConfig());
  }
</script>

{#if previewQuestions}
  <QuizPreview
    questions={previewQuestions}
    isRegenerating={mutation.isPending}
    onAccept={handleAccept}
    onRegenerate={handleRegenerate}
  />
{:else}
  <Card.Root class="game-form-card">
    <Card.Header>
      <Card.Title>{m.game_quiz_config_title()}</Card.Title>
      <Card.Description>{m.game_quiz_config_description()}</Card.Description>
    </Card.Header>
    <Card.Content>
      <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="quiz-config-form">
        <div class="quiz-config-form__field">
          <Label for="primaryTheme">{m.game_quiz_config_theme_label()}</Label>
          <Input
            id="primaryTheme"
            bind:value={primaryTheme}
            placeholder={m.game_quiz_config_theme_placeholder()}
            required
          />
        </div>

        <div class="quiz-config-form__field">
          <Label for="category">{m.game_quiz_config_category_label()}</Label>
          <select
            id="category"
            bind:value={category}
            class="premium-select"
          >
            {#each categories as cat}
              <option value={cat}>{cat}</option>
            {/each}
          </select>
        </div>

        <div class="quiz-config-form__field">
          <Label for="difficulty">{m.game_quiz_config_difficulty_label()}</Label>
          <select
            id="difficulty"
            bind:value={difficulty}
            class="premium-select"
          >
            {#each difficulties as diff}
              <option value={diff}>{diff}</option>
            {/each}
          </select>
        </div>

        <div class="quiz-config-form__field">
          <Label for="questionCount">{m.game_quiz_config_question_count_label()}</Label>
          <Input
            id="questionCount"
            type="number"
            bind:value={questionCount}
            min={3}
            max={30}
          />
        </div>

        {#if mutation.isError}
          <p class="quiz-config-form__error">{m.game_quiz_config_error()}</p>
        {/if}

        <Button type="submit" disabled={mutation.isPending || !primaryTheme.trim()} class="quiz-config-form__submit">
          {mutation.isPending ? m.game_quiz_config_submit_loading() : m.game_quiz_config_submit()}
        </Button>
      </form>
    </Card.Content>
  </Card.Root>
{/if}

<style>
  .quiz-config-form > :global(* + *) {
    margin-top: var(--space-4);
  }
  .quiz-config-form__field > :global(* + *) {
    margin-top: var(--space-2);
  }
  .quiz-config-form__error {
    font-size: var(--text-sm);
    line-height: var(--leading-sm);
    color: #ef4444;
  }
  :global(.quiz-config-form__submit) {
    width: 100%;
  }
</style>
