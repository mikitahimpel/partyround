<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { PublicKicker } from "$lib/components/layout";
  import { GamePhaseHeader } from "$lib/modules/game/core";
  import { LoadingState } from "$lib/ui/components/alert";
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

<GamePhaseHeader>
  <div>
    <PublicKicker>{m.game_quiz_playing_kicker()}</PublicKicker>
    <h2>{m.game_quiz_playing_question_heading({ number: questionIndex + 1 })}</h2>
    <p>{m.game_quiz_playing_subtitle()}</p>
  </div>
</GamePhaseHeader>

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
      <div class="quiz-playing__submit-row">
        <Button onclick={submitSingleSelect} disabled={!selectedOption || isSubmitted} class="quiz-playing__submit-button">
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
      <div class="quiz-playing__submit-row">
        <Button onclick={submitMultiSelect} disabled={selectedOptions.length === 0 || isSubmitted} class="quiz-playing__submit-button">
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
  <LoadingState>{m.game_quiz_playing_waiting_questions()}</LoadingState>
{/if}

<style>
  .quiz-playing__submit-row {
    margin-top: var(--space-4);
  }
  :global(.quiz-playing__submit-button) {
    width: 100%;
  }

  .answer-progress-card {
    display: grid;
    gap: 0.62rem;
    margin-top: 1rem;
    padding: 0.82rem;
    background:
      radial-gradient(circle at 100% 0%, rgba(35, 183, 210, 0.08), transparent 8rem),
      rgba(16, 16, 20, 0.045);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: var(--radius);
  }

  .answer-progress-card div:first-child {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .answer-progress-card span {
    color: rgba(16, 16, 20, 0.58);
    font-size: 0.86rem;
    font-weight: 680;
  }

  .answer-progress-card strong {
    color: #101014;
    font-size: 0.86rem;
    font-weight: 780;
  }

  .answer-progress-card__meter {
    position: relative;
    overflow: hidden;
    height: 0.42rem;
    background: rgba(16, 16, 20, 0.07);
    border-radius: 999px;
  }

  .answer-progress-card__meter span {
    position: absolute;
    inset: 0 auto 0 0;
    width: var(--answer-progress, 0%);
    background: #23b7d2;
    border-radius: inherit;
    box-shadow: 0 0 18px rgba(35, 183, 210, 0.24);
  }

  @media (max-width: 640px) {
    .answer-progress-card div:first-child {
      align-items: flex-start;
      flex-direction: column;
    }
  }
</style>
