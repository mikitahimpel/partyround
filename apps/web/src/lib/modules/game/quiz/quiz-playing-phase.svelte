<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import QuestionCard from "./question-card.svelte";
  import SingleSelectControl from "./single-select-control.svelte";
  import MultiSelectControl from "./multi-select-control.svelte";
  import TextInputControl from "./text-input-control.svelte";

  type Question = {
    id: string;
    question: string;
    controlType: "single-select" | "multi-select" | "text-input";
    options: ReadonlyArray<{ id: string; label: string }>;
    difficulty: string;
    points?: number;
  };

  type Props = {
    currentQuestion: Question | undefined;
    questionIndex: number;
    totalQuestions: number;
    onSubmitAnswer: (answer: { questionId: string; selectedOptionIds: string[]; textAnswer?: string }) => void;
  };

  let { currentQuestion, questionIndex, totalQuestions, onSubmitAnswer }: Props = $props();

  let selectedOption = $state<string | null>(null);
  let selectedOptions = $state<string[]>([]);
  let textAnswer = $state("");

  function submitSingleSelect() {
    if (!currentQuestion || !selectedOption) return;
    onSubmitAnswer({ questionId: currentQuestion.id, selectedOptionIds: [selectedOption] });
    selectedOption = null;
  }

  function submitMultiSelect() {
    if (!currentQuestion || selectedOptions.length === 0) return;
    onSubmitAnswer({ questionId: currentQuestion.id, selectedOptionIds: selectedOptions });
    selectedOptions = [];
  }

  function submitTextInput() {
    if (!currentQuestion || !textAnswer.trim()) return;
    onSubmitAnswer({ questionId: currentQuestion.id, selectedOptionIds: [], textAnswer: textAnswer.trim() });
    textAnswer = "";
  }
</script>

<div class="game-phase-header">
  <div>
    <span class="public-kicker">Quiz</span>
    <h2>Question {questionIndex + 1}</h2>
    <p>Choose with care. The room sees the score when the round flips.</p>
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
        selected={selectedOption}
        onSelect={(id) => { selectedOption = id; }}
      />
      <div class="mt-4">
        <Button onclick={submitSingleSelect} disabled={!selectedOption} class="w-full">Submit Answer</Button>
      </div>
    {:else if currentQuestion.controlType === "multi-select"}
      <MultiSelectControl
        options={currentQuestion.options}
        selected={selectedOptions}
        onToggle={(id) => {
          selectedOptions = selectedOptions.includes(id)
            ? selectedOptions.filter((o) => o !== id)
            : [...selectedOptions, id];
        }}
      />
      <div class="mt-4">
        <Button onclick={submitMultiSelect} disabled={selectedOptions.length === 0} class="w-full">Submit Answer</Button>
      </div>
    {:else if currentQuestion.controlType === "text-input"}
      <TextInputControl bind:value={textAnswer} onSubmit={submitTextInput} />
    {/if}
  </QuestionCard>
{:else}
  <p class="app-loading-state">Waiting for questions...</p>
{/if}
