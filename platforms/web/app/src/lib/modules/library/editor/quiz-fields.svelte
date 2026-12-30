<script lang="ts">
  import { Plus, Trash2, X } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Section } from "@partyround/ui/section";
  import { Select } from "@partyround/ui/select";
  import { Textarea } from "@partyround/ui/textarea";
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

  function setCategory(question: EditableQuestion, value: string) {
    const category = value.trim();
    if (category === "") delete question.category;
    else question.category = category;
  }

  function setPoints(question: EditableQuestion, value: string) {
    const points = Number.parseInt(value, 10);
    if (Number.isNaN(points)) delete question.points;
    else question.points = points;
  }

  function setRound(question: EditableQuestion, value: string) {
    const round = Number.parseInt(value, 10);
    if (Number.isNaN(round)) delete question.round;
    else question.round = round;
  }
</script>

<ol class="questions">
  {#each content.questions as question, index (question.id)}
    <li>
      <Section level={3} title={m.library_quiz_question_number({ number: index + 1 })}>
        {#snippet actions()}
          <Button
            variant="ghost"
            size="icon"
            aria-label={m.library_remove()}
            disabled={content.questions.length === 1}
            onclick={() => content.questions.splice(index, 1)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        {/snippet}

        <Textarea
          rows={2}
          placeholder={m.library_quiz_question_placeholder()}
          aria-label={m.library_quiz_question_label({ number: index + 1 })}
          bind:value={question.question}
        />

        <ImageSlot
          uploadKey={question.id}
          image={question.image}
          prompt={question.question}
          onChange={(image) => setImage(question, image)}
        />

        <div class="question__settings">
          <Field id="{question.id}-type" kind="group" label={m.library_quiz_type_label()}>
            {#snippet children()}
              <SegmentedControl
                options={typeOptions}
                value={question.controlType}
                width="fill"
                label={m.library_quiz_type_label()}
                onValueChange={(value) => setType(index, value)}
              />
            {/snippet}
          </Field>
          <Field id="{question.id}-difficulty" label={m.library_quiz_difficulty_label()}>
            {#snippet children(attributes)}
              <Select {...attributes} bind:value={question.difficulty}>
                {#each difficulties as difficulty (difficulty.value)}
                  <option value={difficulty.value}>{difficulty.label()}</option>
                {/each}
              </Select>
            {/snippet}
          </Field>
          <Field id="{question.id}-round" label={m.library_quiz_round_label()}>
            {#snippet children(attributes)}
              <Input
                {...attributes}
                type="number"
                min="1"
                max="20"
                value={question.round ?? ""}
                oninput={(event) => setRound(question, event.currentTarget.value)}
              />
            {/snippet}
          </Field>
        </div>

        <div class="question__board">
          <Field
            id="{question.id}-category"
            label={m.library_quiz_category_label()}
            help={m.library_quiz_category_hint()}
          >
            {#snippet children(attributes)}
              <Input
                {...attributes}
                maxlength={40}
                placeholder={m.library_quiz_category_placeholder()}
                value={question.category ?? ""}
                oninput={(event) => setCategory(question, event.currentTarget.value)}
              />
            {/snippet}
          </Field>
          <Field id="{question.id}-points" label={m.library_quiz_points_label()}>
            {#snippet children(attributes)}
              <Input
                {...attributes}
                type="number"
                min="0"
                max="1000"
                step="100"
                placeholder="10"
                value={question.points ?? ""}
                oninput={(event) => setPoints(question, event.currentTarget.value)}
              />
            {/snippet}
          </Field>
        </div>

        {#if question.controlType === "text-input"}
          <Field id="{question.id}-answers" label={m.library_quiz_answers_label()}>
            {#snippet children(attributes)}
              <WordListInput
                {...attributes}
                words={question.correctAnswers}
                separator=", "
                parse={parseAnswers}
                placeholder={m.library_quiz_answers_placeholder()}
                onWords={(answers) => (question.correctAnswers = answers)}
              />
            {/snippet}
          </Field>
        {:else}
          <div class="options">
            <ul class="options__list">
              {#each question.options as option (option.id)}
                <li class="option">
                  <input
                    class="option__correct"
                    type={question.controlType === "single-select" ? "radio" : "checkbox"}
                    name="correct-{question.id}"
                    checked={question.correctAnswers.includes(option.id)}
                    aria-label={m.library_quiz_correct_label()}
                    onchange={() => (question.correctAnswers = toggleCorrect(question, option.id))}
                  />
                  <Input
                    bind:value={option.label}
                    placeholder={m.library_quiz_option_placeholder()}
                  />
                  <div class="option__picture">
                    <ImageSlot
                      uploadKey="{question.id}/{option.id}"
                      image={option.image}
                      prompt={option.label}
                      size="compact"
                      onChange={(image) => setImage(option, image)}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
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
              <Button variant="outline" class="options__add" onclick={() => addOption(question)}>
                <Plus aria-hidden="true" />
                {m.library_quiz_add_option()}
              </Button>
            {/if}
          </div>
        {/if}
      </Section>
    </li>
  {/each}
</ol>

{#if content.questions.length < MAX_QUESTIONS}
  <Button variant="secondary" class="questions__add" onclick={addQuestion}>
    <Plus aria-hidden="true" />
    {m.library_quiz_add_question()}
  </Button>
{/if}

<style>
  .questions {
    display: grid;
    gap: var(--page-gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .question__settings {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) 6rem;
    gap: var(--space-3);
    align-items: start;
  }

  @media (max-width: 639px) {
    .question__settings {
      grid-template-columns: minmax(0, 1fr) 6rem;
    }

    .question__settings > :global(:first-child) {
      grid-column: 1 / -1;
    }
  }

  .question__board {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 6rem;
    gap: var(--space-3);
    align-items: start;
  }

  .options {
    display: grid;
    gap: var(--field-gap);
  }

  .options__list {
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

  .option__correct {
    width: var(--space-5);
    height: var(--space-5);
    margin: 0;
    accent-color: var(--color-success);
  }

  .options :global(.options__add),
  :global(.questions__add) {
    justify-self: start;
  }
</style>
