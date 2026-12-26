<script lang="ts">
  import { Exit } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { generateQuizAtom } from "@partyround/client-session";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import * as Card from "@partyround/ui/card";
  import { GameFormCard } from "$lib/modules/game/core";
  import type { QuizConfig, QuizQuestion, QuizTeamMode } from "@partyround/schema";
  import QuizPreview from "../quiz-preview/quiz-preview.svelte";
  import QuizChatPanel from "../quiz-chat-panel/quiz-chat-panel.svelte";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    roomCode: string;
    teamMode?: QuizTeamMode;
    onGenerated?: (questions: ReadonlyArray<QuizQuestion>) => void;
  };

  let { roomCode, teamMode = "ffa", onGenerated }: Props = $props();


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

  type Mode = "form" | "chat";

  let primaryTheme = $state("");
  let category = $state<(typeof categories)[number]>("general");
  let difficulty = $state<(typeof difficulties)[number]>("medium");
  let questionCount = $state(10);
  let previewQuestions = $state<ReadonlyArray<QuizQuestion> | null>(null);
  let mode = $state<Mode>("form");

  function buildConfig(): QuizConfig {
    return {
      primaryTheme: primaryTheme.trim(),
      category,
      difficulty,
      teamMode,
      questionCount,
    };
  }

  const generate = useAtomAction(generateQuizAtom);

  async function generatePreview() {
    const exit = await generate.trigger({
      params: { code: roomCode },
      payload: { config: buildConfig() },
    });
    if (Exit.isSuccess(exit)) previewQuestions = exit.value.questions;
  }

  function handleSubmit() {
    if (!primaryTheme.trim()) return;
    void generatePreview();
  }

  function handleAccept() {
    if (!previewQuestions) return;
    onGenerated?.(previewQuestions);
  }

  function handleRegenerate() {
    void generatePreview();
  }

  function handleChatQuestions(questions: ReadonlyArray<QuizQuestion>) {
    previewQuestions = questions;
  }
</script>

{#if previewQuestions}
  <div class="quiz-iterate">
    <QuizPreview
      questions={previewQuestions}
      isRegenerating={generate.isRunning}
      onAccept={handleAccept}
      onRegenerate={handleRegenerate}
    />
    <GameFormCard class="quiz-iterate__chat">
      <Card.Content>
        <QuizChatPanel
          {roomCode}
          config={buildConfig()}
          currentQuestions={previewQuestions}
          onQuestions={handleChatQuestions}
        />
      </Card.Content>
    </GameFormCard>
  </div>
{:else}
  <GameFormCard>
    <Card.Header>
      <Card.Title>{m.game_quiz_config_title()}</Card.Title>
      <Card.Description>{m.game_quiz_config_description()}</Card.Description>
    </Card.Header>
    <Card.Content>
      <div
        class="quiz-tabs"
        role="radiogroup"
        aria-label={m.game_quiz_config_title()}
      >
        <button
          type="button"
          role="radio"
          aria-checked={mode === "form"}
          class="quiz-tab"
          class:quiz-tab--active={mode === "form"}
          onclick={() => (mode = "form")}
        >
          {m.game_quiz_chat_tab_form()}
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={mode === "chat"}
          class="quiz-tab"
          class:quiz-tab--active={mode === "chat"}
          onclick={() => (mode = "chat")}
        >
          {m.game_quiz_chat_tab_chat()}
        </button>
      </div>

      {#if mode === "form"}
        <form
          onsubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          class="quiz-config-form"
        >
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
            <select id="category" bind:value={category} class="premium-select">
              {#each categories as cat}
                <option value={cat}>{cat}</option>
              {/each}
            </select>
          </div>

          <div class="quiz-config-form__field">
            <Label for="difficulty">{m.game_quiz_config_difficulty_label()}</Label>
            <select id="difficulty" bind:value={difficulty} class="premium-select">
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

          {#if AsyncResult.isFailure(generate.result)}
            <p class="quiz-config-form__error">{m.game_quiz_config_error()}</p>
          {/if}

          <Button
            type="submit"
            disabled={generate.isRunning || !primaryTheme.trim()}
            class="quiz-config-form__submit"
          >
            {generate.isRunning
              ? m.game_quiz_config_submit_loading()
              : m.game_quiz_config_submit()}
          </Button>
        </form>
      {:else}
        <QuizChatPanel
          {roomCode}
          config={buildConfig()}
          currentQuestions={previewQuestions}
          onQuestions={handleChatQuestions}
        />
      {/if}
    </Card.Content>
  </GameFormCard>
{/if}

<style>
  .premium-select {
    display: flex;
    width: 100%;
    min-height: 3rem;
    min-width: 0;
    padding: 0 0.85rem;
    color: #101014;
    font-size: 0.875rem;
    font-weight: 650;
    background: rgba(255, 255, 255, 0.78);
    border: 1px solid rgba(16, 16, 20, 0.12);
    border-radius: 0.5rem;
    outline: none;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72);
  }

  .premium-select:focus-visible {
    border-color: rgba(16, 16, 20, 0.28);
    box-shadow: 0 0 0 3px rgba(16, 16, 20, 0.08);
  }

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

  /* Segmented mode switcher */
  .quiz-tabs {
    display: inline-flex;
    padding: 0.22rem;
    margin-bottom: var(--space-4);
    background: rgba(16, 16, 20, 0.05);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
  }

  .quiz-tab {
    padding: 0.4rem 0.85rem;
    color: rgba(16, 16, 20, 0.6);
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    background: transparent;
    border: 0;
    border-radius: 999px;
    cursor: pointer;
    transition:
      color var(--duration-fast) var(--ease-out),
      background var(--duration-fast) var(--ease-out),
      box-shadow var(--duration-fast) var(--ease-out);
  }

  .quiz-tab:hover {
    color: #101014;
  }

  .quiz-tab--active {
    color: #101014;
    background: #ffffff;
    box-shadow:
      0 4px 10px rgba(16, 16, 20, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.9);
  }

  /* Iterate layout — preview + chat together */
  .quiz-iterate {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    width: min(100%, 30rem);
    margin-inline: auto;
  }

  :global(.quiz-iterate__chat) {
    width: 100%;
  }
</style>
