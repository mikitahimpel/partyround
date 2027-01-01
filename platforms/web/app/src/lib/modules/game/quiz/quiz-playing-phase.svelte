<script lang="ts">
  import { LoadingState } from "@partyround/ui/alert";
  import type { PublicQuizAnswer, PublicQuizQuestion } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import AnswerProgress from "./answer-progress/answer-progress.svelte";
  import MultiSelectControl from "./multi-select-control/multi-select-control.svelte";
  import QuestionCard from "./question-card/question-card.svelte";
  import SingleSelectControl from "./single-select-control/single-select-control.svelte";
  import SubmitBar from "./submit-bar/submit-bar.svelte";
  import TextInputControl from "./text-input-control/text-input-control.svelte";

  type Props = {
    currentQuestion: PublicQuizQuestion | undefined;
    /** The question's number as players count it: its place in the quiz or on the board. */
    questionNumber: number;
    totalQuestions: number;
    /** The teammate who already answered for the viewer's team. */
    answeredBy?: string;
    submittedAnswer?: PublicQuizAnswer;
    answeredCount: number;
    totalPlayers: number;
    onSubmitAnswer: (answer: {
      questionId: string;
      selectedOptionIds: string[];
      textAnswer?: string;
    }) => void;
  };

  let {
    currentQuestion,
    questionNumber,
    totalQuestions,
    answeredBy,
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
      answeredBy !== undefined ||
      Boolean(currentQuestion && localSubmittedQuestionId === currentQuestion.id),
  );
  const displaySelectedOption = $derived(
    submittedAnswer?.selectedOptionIds?.[0] ?? selectedOption,
  );
  const displaySelectedOptions = $derived(submittedAnswer?.selectedOptionIds ?? selectedOptions);
  // The picked answer as the player reads it: the option's label, several joined, or the typed text.
  const answerLabel = $derived.by(() => {
    if (!currentQuestion) return undefined;
    if (currentQuestion.controlType === "text-input") {
      return (submittedAnswer?.textAnswer ?? textAnswer).trim() || undefined;
    }
    const ids =
      currentQuestion.controlType === "multi-select"
        ? displaySelectedOptions
        : [displaySelectedOption].filter((id) => id !== null);
    const labels = currentQuestion.options
      .filter((option) => ids.includes(option.id))
      .map((option) => option.label.trim());
    return labels.length > 0 ? labels.join(", ") : undefined;
  });
  const waitingCount = $derived(Math.max(0, totalPlayers - answeredCount));
  // Several picked answers are counted rather than named.
  const answerCount = $derived(
    currentQuestion?.controlType === "multi-select" ? displaySelectedOptions.length : 1,
  );
  const hasAnswer = $derived(answerPresent());
  const isTyped = $derived(currentQuestion?.controlType === "text-input");
  const doneTitle = $derived(
    answeredBy === undefined ? undefined : m.game_quiz_team_answered({ name: answeredBy }),
  );

  function answerPresent() {
    switch (currentQuestion?.controlType) {
      case "single-select":
        return selectedOption !== null;
      case "multi-select":
        return selectedOptions.length > 0;
      default:
        return textAnswer.trim().length > 0;
    }
  }

  function toggleOption(optionId: string) {
    const isChosen = selectedOptions.includes(optionId);
    selectedOptions = isChosen
      ? selectedOptions.filter((chosen) => chosen !== optionId)
      : [...selectedOptions, optionId];
  }

  function markSubmitted() {
    if (currentQuestion) localSubmittedQuestionId = currentQuestion.id;
  }

  function submitChoice() {
    if (!currentQuestion || !hasAnswer || isSubmitted) return;
    const selectedOptionIds =
      currentQuestion.controlType === "single-select" && selectedOption
        ? [selectedOption]
        : selectedOptions;
    onSubmitAnswer({ questionId: currentQuestion.id, selectedOptionIds });
    markSubmitted();
  }

  function submitTextInput() {
    const trimmed = textAnswer.trim();
    if (!currentQuestion || !trimmed || isSubmitted) return;
    onSubmitAnswer({ questionId: currentQuestion.id, selectedOptionIds: [], textAnswer: trimmed });
    markSubmitted();
  }
</script>

{#snippet submitFooter()}
  <SubmitBar
    submitted={isSubmitted}
    {doneTitle}
    {answerLabel}
    {answerCount}
    {waitingCount}
    canSubmit={hasAnswer}
    onSubmit={isTyped ? submitTextInput : submitChoice}
  />
{/snippet}

{#if currentQuestion}
  <QuestionCard
    questionText={currentQuestion.question}
    {questionNumber}
    category={currentQuestion.category}
    {totalQuestions}
    difficulty={currentQuestion.difficulty}
    points={currentQuestion.points}
    image={currentQuestion.image}
  >
    {#snippet status()}
      <AnswerProgress answered={answeredCount} total={totalPlayers} />
    {/snippet}

    {#if currentQuestion.controlType === "single-select"}
      <SingleSelectControl
        options={currentQuestion.options}
        selected={displaySelectedOption}
        onSelect={(id) => (selectedOption = id)}
        disabled={isSubmitted}
      />
    {:else if currentQuestion.controlType === "multi-select"}
      <MultiSelectControl
        options={currentQuestion.options}
        selected={displaySelectedOptions}
        onToggle={toggleOption}
        disabled={isSubmitted}
      />
    {:else}
      <TextInputControl
        bind:value={textAnswer}
        onSubmit={submitTextInput}
        disabled={isSubmitted}
        withButton={false}
      />
    {/if}

  </QuestionCard>
  <!-- Every answer sends from the step bar; a typed one also sends on Enter. -->
  {@render submitFooter()}
{:else}
  <LoadingState>{m.game_quiz_playing_waiting_questions()}</LoadingState>
{/if}
