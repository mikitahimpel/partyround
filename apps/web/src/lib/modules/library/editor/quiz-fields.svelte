<script lang="ts">
  import { Plus, Trash2, X } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { SegmentedControl, type SegmentedOption } from "@partyround/ui/segmented-control";
  import type { ImageRef } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import { newQuestion } from "../pack-draft";
  import {
    changeType,
    MAX_OPTIONS,
    nextOptionId,
    parseAnswers,
    removeOption,
    toggleCorrect,
    type EditableQuestion,
  } from "./quiz-question";
  import ImageSlot from "./image-slot.svelte";
  import WordListInput from "./word-list-input.svelte";

  const MAX_QUESTIONS = 50;

  type Props = { content: { questions: Array<EditableQuestion> } };

  let { content = $bindable() }: Props = $props();

  const typeOptions: ReadonlyArray<SegmentedOption> = [
    { value: "single-select", label: m.library_quiz_type_single() },
    { value: "multi-select", label: m.library_quiz_type_multi() },
    { value: "text-input", label: m.library_quiz_type_text() },
  ];

  const difficulties = [
    { value: "easy", label: m.library_quiz_difficulty_easy },
    { value: "medium", label: m.library_quiz_difficulty_medium },
    { value: "hard", label: m.library_quiz_difficulty_hard },
  ] as const;

  function setType(index: number, value: string) {
    const question = content.questions[index];
    if (!question) return;
    const type = typeOptions.find((option) => option.value === value)?.value;
    if (type) content.questions[index] = changeType(question, type as EditableQuestion["controlType"]);
  }

  function addQuestion() {
    const ids = new Set(content.questions.map((question) => question.id));
    let next = content.questions.length + 1;
    while (ids.has(`q${next}`)) next += 1;
    content.questions.push(newQuestion(next) as EditableQuestion);
  }

  function addOption(question: EditableQuestion) {
    question.options.push({ id: nextOptionId(question.options), label: "" });
  }

  // A picture removed from the form leaves no empty `image` key for the schema to refuse.
  function setImage(target: { image?: ImageRef }, image: ImageRef | undefined) {
    if (image === undefined) delete target.image;
    else target.image = image;
  }

  function setRound(question: EditableQuestion, value: string) {
    const round = Number.parseInt(value, 10);
    if (Number.isNaN(round)) delete question.round;
    else question.round = round;
  }
</script>

<ol class="questions">
  {#each content.questions as question, index (question.id)}
    <li class="question">
      <div class="question__head">
        <span class="question__number">{m.library_quiz_question_number({ number: index + 1 })}</span>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={m.library_remove()}
          disabled={content.questions.length === 1}
          onclick={() => content.questions.splice(index, 1)}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>

      <textarea
        class="question__text"
        rows="2"
        placeholder={m.library_quiz_question_placeholder()}
        aria-label={m.library_quiz_question_label({ number: index + 1 })}
        bind:value={question.question}
      ></textarea>

      <ImageSlot
        slot={question.id}
        image={question.image}
        prompt={question.question}
        onChange={(image) => setImage(question, image)}
      />

      <div class="question__row">
        <SegmentedControl
          options={typeOptions}
          value={question.controlType}
          size="sm"
          label={m.library_quiz_type_label()}
          onValueChange={(value) => setType(index, value)}
        />
        <label class="question__inline">
          <span>{m.library_quiz_difficulty_label()}</span>
          <select bind:value={question.difficulty}>
            {#each difficulties as difficulty (difficulty.value)}
              <option value={difficulty.value}>{difficulty.label()}</option>
            {/each}
          </select>
        </label>
        <label class="question__inline">
          <span>{m.library_quiz_round_label()}</span>
          <input
            class="question__round"
            type="number"
            min="1"
            max="20"
            value={question.round ?? ""}
            oninput={(event) => setRound(question, event.currentTarget.value)}
          />
        </label>
      </div>

      {#if question.controlType === "text-input"}
        <label class="question__answers">
          <span>{m.library_quiz_answers_label()}</span>
          <WordListInput
            words={question.correctAnswers}
            separator=", "
            parse={parseAnswers}
            placeholder={m.library_quiz_answers_placeholder()}
            onWords={(answers) => (question.correctAnswers = answers)}
          />
        </label>
      {:else}
        <ul class="options">
          {#each question.options as option (option.id)}
            <li class="option">
              <input
                type={question.controlType === "single-select" ? "radio" : "checkbox"}
                name="correct-{question.id}"
                checked={question.correctAnswers.includes(option.id)}
                aria-label={m.library_quiz_correct_label()}
                onchange={() => (question.correctAnswers = toggleCorrect(question, option.id))}
              />
              <Input bind:value={option.label} placeholder={m.library_quiz_option_placeholder()} />
              <div class="option__picture">
                <ImageSlot
                  slot="{question.id}/{option.id}"
                  image={option.image}
                  prompt={option.label}
                  size="compact"
                  onChange={(image) => setImage(option, image)}
                />
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={m.library_remove()}
                disabled={question.options.length <= 2}
                onclick={() => (content.questions[index] = removeOption(question, option.id))}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          {/each}
        </ul>
        {#if question.options.length < MAX_OPTIONS}
          <Button variant="ghost" size="sm" class="question__add" onclick={() => addOption(question)}>
            <Plus aria-hidden="true" />
            {m.library_quiz_add_option()}
          </Button>
        {/if}
      {/if}
    </li>
  {/each}
</ol>

{#if content.questions.length < MAX_QUESTIONS}
  <Button variant="secondary" onclick={addQuestion}>
    <Plus aria-hidden="true" />
    {m.library_quiz_add_question()}
  </Button>
{/if}

<style>
  .questions {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .question {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
  }

  .question__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .question__number {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .question__text {
    width: 100%;
    padding: var(--space-2) var(--space-3);
    color: var(--color-foreground);
    font: inherit;
    font-size: var(--text-body-lg);
    background: var(--color-background);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    resize: vertical;
  }

  .question__row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
  }

  .question__inline {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  .question__inline select,
  .question__round {
    height: var(--space-8);
    padding-inline: var(--space-2);
    color: var(--color-foreground);
    font: inherit;
    background: var(--color-background);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
  }

  .question__round {
    width: var(--space-16);
  }

  .question__answers {
    display: grid;
    gap: var(--space-2);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  .options {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .option {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    gap: var(--space-2);
    align-items: center;
  }

  .option__picture {
    display: contents;
  }

  .option__picture :global(.slot:has(.slot__picture)),
  .option__picture :global(.slot:has(.slot__status)),
  .option__picture :global(.slot:has(.slot__error)) {
    grid-column: 2 / -1;
    order: 1;
  }

  .option input[type="radio"],
  .option input[type="checkbox"] {
    width: var(--space-5);
    height: var(--space-5);
    accent-color: var(--color-success);
  }

  .question :global(.question__add) {
    justify-self: start;
  }
</style>
