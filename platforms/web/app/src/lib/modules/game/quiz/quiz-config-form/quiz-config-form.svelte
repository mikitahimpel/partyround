<script lang="ts">
  import { Exit } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { generateQuizAtom } from "@partyround/client-session";
  import * as Card from "@partyround/ui/card";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import type { QuizConfig, QuizQuestion, QuizTeamMode } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import QuizChatPanel from "../quiz-chat-panel/quiz-chat-panel.svelte";
  import QuizPreview from "../quiz-preview/quiz-preview.svelte";
  import ConfigFields from "./config-fields.svelte";
  import type { QuizCategory, QuizDifficulty } from "./quiz-config-options";

  type Props = {
    roomCode: string;
    teamMode?: QuizTeamMode;
    onGenerated?: (questions: ReadonlyArray<QuizQuestion>) => void;
  };

  let { roomCode, teamMode = "ffa", onGenerated }: Props = $props();

  type Mode = "form" | "chat";

  const DEFAULT_QUESTION_COUNT = 10;

  let primaryTheme = $state("");
  let category = $state<QuizCategory>("general");
  let difficulty = $state<QuizDifficulty>("medium");
  let questionCount = $state(DEFAULT_QUESTION_COUNT);
  let previewQuestions = $state<ReadonlyArray<QuizQuestion> | null>(null);
  let mode = $state<Mode>("form");

  const modeOptions = [
    { value: "form", label: m.game_quiz_chat_tab_form() },
    { value: "chat", label: m.game_quiz_chat_tab_chat() },
  ];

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

  function chooseMode(value: string) {
    mode = value === "chat" ? "chat" : "form";
  }
</script>

<div class={["quiz-setup", { "has-preview": previewQuestions !== null }]} data-mode={mode}>
  {#if previewQuestions === null}
    <div class="quiz-setup__switch">
      <SegmentedControl
        options={modeOptions}
        value={mode}
        label={m.game_quiz_config_title()}
        class="quiz-setup__segments"
        onValueChange={chooseMode}
      />
    </div>
  {/if}

  <div class="quiz-setup__primary">
    {#if previewQuestions}
      <QuizPreview
        questions={previewQuestions}
        isRegenerating={generate.isRunning}
        onAccept={handleAccept}
        onRegenerate={handleRegenerate}
      />
    {:else}
      <ConfigFields
        bind:primaryTheme
        bind:category
        bind:difficulty
        bind:questionCount
        isRunning={generate.isRunning}
        failed={AsyncResult.isFailure(generate.result)}
        onSubmit={handleSubmit}
      />
    {/if}
  </div>

  <div class="quiz-setup__chat">
    <Card.Root class="quiz-setup__chat-card">
      <Card.Header>
        <Card.Title>{m.game_quiz_chat_tab_chat()}</Card.Title>
      </Card.Header>
      <Card.Content class="quiz-setup__chat-content">
        <QuizChatPanel
          {roomCode}
          config={buildConfig()}
          currentQuestions={previewQuestions}
          onQuestions={handleChatQuestions}
        />
      </Card.Content>
    </Card.Root>
  </div>
</div>

<style>
  .quiz-setup {
    display: grid;
    gap: var(--space-4);
    min-width: 0;
  }

  .quiz-setup__switch :global(.quiz-setup__segments) {
    display: grid;
    width: 100%;
  }

  .quiz-setup__primary,
  .quiz-setup__chat {
    display: grid;
    min-width: 0;
  }

  .quiz-setup :global(.quiz-setup__chat-card) {
    height: 100%;
    box-shadow: var(--shadow-xs);
  }

  .quiz-setup :global(.quiz-setup__chat-content) {
    display: grid;
    flex: 1;
  }

  @media (max-width: 1023px) {
    .quiz-setup:not(.has-preview) :global(.quiz-setup__chat-card [data-slot="card-header"]) {
      display: none;
    }

    .quiz-setup:not(.has-preview)[data-mode="form"] .quiz-setup__chat,
    .quiz-setup:not(.has-preview)[data-mode="chat"] .quiz-setup__primary {
      display: none;
    }
  }

  @media (min-width: 1024px) {
    .quiz-setup {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      align-items: start;
      gap: var(--space-6);
    }

    .quiz-setup__switch {
      display: none;
    }

    .quiz-setup__chat {
      position: sticky;
      top: var(--space-6);
    }
  }
</style>
