<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import QuestionCard from "./question-card/question-card.svelte";
  import SingleSelectControl from "./single-select-control/single-select-control.svelte";
  import MultiSelectControl from "./multi-select-control/multi-select-control.svelte";
  import TextInputControl from "./text-input-control/text-input-control.svelte";
  import type { QuizAnswer, QuizQuestion } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    currentQuestion: QuizQuestion | undefined;
    questionIndex: number;
    totalQuestions: number;
    submittedAnswer?: QuizAnswer;
    answeredCount: number;
    totalPlayers: number;
    onSubmitAnswer: (answer: { questionId: string; selectedOptionIds: string[]; textAnswer?: string }) => void;
  };

  let {
    currentQuestion,
    questionIndex,
    totalQuestions,
    submittedAnswer,
    answeredCount,
    totalPlayers,
    onSubmitAnswer,
  }: Props = $props();

  let selectedOption = $state<string | null>(null);
  let selectedOptions = $state<string[]>([]);
  let textAnswer = $state("");
  let localSubmittedQuestionId = $state<string | null>(null);

  const isSubmitted = $derived(
    Boolean(submittedAnswer) ||
      Boolean(currentQuestion && localSubmittedQuestionId === currentQuestion.id),
  );
  const displaySelectedOption = $derived(submittedAnswer?.selectedOptionIds[0] ?? selectedOption);
  const displaySelectedOptions = $derived(submittedAnswer?.selectedOptionIds ?? selectedOptions);
  const answerProgress = $derived(
    m.game_quiz_playing_progress_value({ answered: answeredCount, total: totalPlayers }),
  );
  const answerProgressPercent = $derived(
    totalPlayers > 0 ? Math.min(100, Math.max(0, (answeredCount / totalPlayers) * 100)) : 0,
  );

  function markSubmitted() {
    if (currentQuestion) localSubmittedQuestionId = currentQuestion.id;
  }

  function submitSingleSelect() {
    if (!currentQuestion || !selectedOption || isSubmitted) return;
    onSubmitAnswer({ questionId: currentQuestion.id, selectedOptionIds: [selectedOption] });
    markSubmitted();
  }

  function submitMultiSelect() {
    if (!currentQuestion || selectedOptions.length === 0 || isSubmitted) return;
    onSubmitAnswer({ questionId: currentQuestion.id, selectedOptionIds: selectedOptions });
    markSubmitted();
  }

  function submitTextInput() {
    if (!currentQuestion || !textAnswer.trim() || isSubmitted) return;
    onSubmitAnswer({ questionId: currentQuestion.id, selectedOptionIds: [], textAnswer: textAnswer.trim() });
    markSubmitted();
  }
</script>

<div class="game-phase-header">
  <div>
    <span class="public-kicker">{m.game_quiz_playing_kicker()}</span>
    <h2>{m.game_quiz_playing_question_heading({ number: questionIndex + 1 })}</h2>
    <p>{m.game_quiz_playing_subtitle()}</p>
  </div>
</div>

{#if currentQuestion}
  <QuestionCard
    questionText={currentQuestion.question}
    questionNumber={questionIndex + 1}
    {totalQuestions}
    difficulty={currentQuestion.difficulty}
    points={currentQuestion.points}
  >
    {#if currentQuestion.controlType === "single-select"}
      <SingleSelectControl
        options={currentQuestion.options}
        selected={displaySelectedOption}
        onSelect={(id) => { selectedOption = id; }}
        disabled={isSubmitted}
      />
      <div class="mt-4">
        <Button onclick={submitSingleSelect} disabled={!selectedOption || isSubmitted} class="w-full">
          {m.game_quiz_playing_submit_answer()}
        </Button>
      </div>
    {:else if currentQuestion.controlType === "multi-select"}
      <MultiSelectControl
        options={currentQuestion.options}
        selected={displaySelectedOptions}
        onToggle={(id) => {
          selectedOptions = selectedOptions.includes(id)
            ? selectedOptions.filter((o) => o !== id)
            : [...selectedOptions, id];
        }}
        disabled={isSubmitted}
      />
      <div class="mt-4">
        <Button onclick={submitMultiSelect} disabled={selectedOptions.length === 0 || isSubmitted} class="w-full">
          {m.game_quiz_playing_submit_answer()}
        </Button>
      </div>
    {:else if currentQuestion.controlType === "text-input"}
      <TextInputControl bind:value={textAnswer} onSubmit={submitTextInput} disabled={isSubmitted} />
    {/if}

    <div class="answer-progress-card" role="status" aria-live="polite">
      <div>
        <span>{isSubmitted ? m.game_quiz_playing_progress_submitted() : m.game_quiz_playing_progress_waiting()}</span>
        <strong>{answerProgress}</strong>
      </div>
      <div class="answer-progress-card__meter" style={`--answer-progress: ${answerProgressPercent}%`}>
        <span></span>
      </div>
    </div>
  </QuestionCard>
{:else}
  <p class="app-loading-state">{m.game_quiz_playing_waiting_questions()}</p>
{/if}
