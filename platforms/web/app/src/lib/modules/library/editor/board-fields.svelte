<script lang="ts">
  import {
    BID_NAME,
    GIFT_NAME,
    MAX_QUESTIONS_PER_THEME,
    MAX_ROUNDS,
    MAX_THEMES_PER_ROUND,
    MIN_QUESTIONS_PER_THEME,
    MIN_ROUNDS,
    MIN_THEMES_PER_ROUND,
    type BoardSize,
  } from "@partyround/game-board";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Section } from "@partyround/ui/section";
  import { SegmentedControl, type SegmentedOption } from "@partyround/ui/segmented-control";
  import { Select } from "@partyround/ui/select";
  import { Textarea } from "@partyround/ui/textarea";
  import { getLocale } from "$lib/paraglide/runtime";
  import * as m from "$lib/paraglide/messages";
  import {
    boardSizeOf,
    droppedQuestions,
    resizedSet,
    setSpecial,
    valueAt,
    valueRange,
    type EditableBoardSet,
    type EditableFinal,
  } from "./board-set";

  // The set's title, id and language follow the pack's; `checkDraft` fills them in.
  type Props = { content: { set: EditableBoardSet } };

  let { content = $bindable() }: Props = $props();

  const specials = $derived([
    { value: "", label: m.library_board_special_none() },
    { value: "gift", label: GIFT_NAME[getLocale()] },
    { value: "bid", label: BID_NAME[getLocale()] },
  ]);

  const countOptions = (min: number, max: number): ReadonlyArray<SegmentedOption> =>
    Array.from({ length: max - min + 1 }, (_value, index) => {
      const count = String(min + index);
      return { value: count, label: count };
    });

  const ROUND_OPTIONS = countOptions(MIN_ROUNDS, MAX_ROUNDS);
  const THEME_OPTIONS = countOptions(MIN_THEMES_PER_ROUND, MAX_THEMES_PER_ROUND);
  const QUESTION_OPTIONS = countOptions(MIN_QUESTIONS_PER_THEME, MAX_QUESTIONS_PER_THEME);
  const FINAL_ON = "on";
  const finalOptions = $derived([
    { value: FINAL_ON, label: m.library_board_final_on() },
    { value: "off", label: m.library_board_final_off() },
  ]);

  const size = $derived(boardSizeOf(content.set));
  const questionsPerTheme = $derived(size.questions);
  // A final switched off comes back as it was written, while the editor stays open.
  let keptFinal = $state<EditableFinal | undefined>(undefined);
  // Bumped when the author keeps the old size, so the controls show it again.
  let sizeControls = $state(0);

  type FinalText = "theme" | "question" | "answer";
  // The final's fields show only while the set has a final, so a write always finds one.
  const finalText = (field: FinalText) => content.set.final?.[field] ?? "";
  const setFinalText = (field: FinalText, text: string) => {
    if (content.set.final !== undefined) content.set.final[field] = text;
  };

  const resize = (change: Partial<BoardSize>) => {
    const next = { ...size, ...change };
    const dropped = droppedQuestions(content.set, next);
    if (dropped > 0 && !window.confirm(m.library_board_resize_confirm({ count: dropped }))) {
      sizeControls += 1;
      return;
    }
    if (!next.final && content.set.final !== undefined) keptFinal = content.set.final;
    content.set = resizedSet(content.set, next, content.set.final ?? keptFinal);
  };
</script>

<div class="board-fields">
  <p class="board-fields__hint">{m.library_board_hint()}</p>

  <Section level={3} title={m.library_board_size_title()}>
    {#key sizeControls}
      <div class="size">
        <div class="size__row">
          <span class="size__label">{m.library_board_size_rounds()}</span>
          <SegmentedControl
            options={ROUND_OPTIONS}
            value={String(size.rounds)}
            width="fill"
            label={m.library_board_size_rounds()}
            onValueChange={(value) => resize({ rounds: Number(value) })}
          />
        </div>
        <div class="size__row">
          <span class="size__label">{m.library_board_size_themes()}</span>
          <SegmentedControl
            options={THEME_OPTIONS}
            value={String(size.themes)}
            width="fill"
            label={m.library_board_size_themes()}
            onValueChange={(value) => resize({ themes: Number(value) })}
          />
        </div>
        <div class="size__row">
          <span class="size__label">{m.library_board_size_questions()}</span>
          <SegmentedControl
            options={QUESTION_OPTIONS}
            value={String(size.questions)}
            width="fill"
            label={m.library_board_size_questions()}
            onValueChange={(value) => resize({ questions: Number(value) })}
          />
        </div>
        <div class="size__row">
          <span class="size__label">{m.library_board_size_final()}</span>
          <SegmentedControl
            options={finalOptions}
            value={size.final ? FINAL_ON : "off"}
            width="fill"
            label={m.library_board_size_final()}
            onValueChange={(value) => resize({ final: value === FINAL_ON })}
          />
        </div>
      </div>
    {/key}
  </Section>

  {#each content.set.rounds as round, roundIndex (roundIndex)}
    <Section
      level={3}
      title={m.library_board_round_title({
        number: roundIndex + 1,
        values: valueRange(roundIndex, questionsPerTheme),
      })}
    >
      {#each round.themes as theme, themeIndex (themeIndex)}
        {const prefix = $derived(`board-${roundIndex}-${themeIndex}`)}
        <fieldset class="theme">
          <Field
            id="{prefix}-title"
            label={m.library_board_theme_label({ number: themeIndex + 1 })}
          >
            {#snippet children(attributes)}
              <Input
                {...attributes}
                bind:value={theme.title}
                placeholder={m.library_board_theme_placeholder()}
              />
            {/snippet}
          </Field>
          <ol class="theme__questions">
            {#each theme.questions as question, row (row)}
              <li class="cell">
                <span class="cell__value">{valueAt(roundIndex, row)}</span>
                <Textarea
                  bind:value={question.question}
                  rows={2}
                  aria-label={m.library_board_question_label({
                    theme: themeIndex + 1,
                    value: valueAt(roundIndex, row),
                  })}
                  placeholder={m.library_board_question_placeholder()}
                />
                <Input
                  bind:value={question.answer}
                  aria-label={m.library_board_answer_label({
                    theme: themeIndex + 1,
                    value: valueAt(roundIndex, row),
                  })}
                  placeholder={m.library_board_answer_placeholder()}
                />
                <Select
                  value={question.special ?? ""}
                  aria-label={m.library_board_special_label()}
                  onchange={(event) => setSpecial(question, event.currentTarget.value)}
                >
                  {#each specials as special (special.value)}
                    <option value={special.value}>{special.label}</option>
                  {/each}
                </Select>
              </li>
            {/each}
          </ol>
        </fieldset>
      {/each}
    </Section>
  {/each}

  {#if content.set.final}
    <Section level={3} title={m.library_board_final_title()}>
      <Field id="board-final-theme" label={m.library_board_final_theme_label()}>
        {#snippet children(attributes)}
          <Input {...attributes} bind:value={() => finalText("theme"), (text) => setFinalText("theme", text)} />
        {/snippet}
      </Field>
      <Field id="board-final-question" label={m.library_board_final_question_label()}>
        {#snippet children(attributes)}
          <Textarea {...attributes} rows={2} bind:value={() => finalText("question"), (text) => setFinalText("question", text)} />
        {/snippet}
      </Field>
      <Field id="board-final-answer" label={m.library_board_final_answer_label()}>
        {#snippet children(attributes)}
          <Input {...attributes} bind:value={() => finalText("answer"), (text) => setFinalText("answer", text)} />
        {/snippet}
      </Field>
    </Section>
  {/if}
</div>

<style>
  .board-fields {
    display: grid;
    gap: var(--form-gap);
  }

  .board-fields__hint {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
  }

  .size {
    display: grid;
    gap: var(--field-gap);
  }

  /* A label over its control on a phone; side by side, labels in one column, on a desktop. */
  .size__row {
    display: grid;
    gap: var(--space-2);
  }

  .size__label {
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
  }

  @media (min-width: 640px) {
    .size__row {
      grid-template-columns: 12rem minmax(0, 28rem);
      align-items: center;
    }
  }

  .theme {
    display: grid;
    gap: var(--field-gap);
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .theme + .theme {
    padding-top: var(--space-4);
    border-top: 1px solid var(--color-border);
  }

  .theme__questions {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* The value leads each row; on a phone the answer and the special wrap under the question. */
  .cell {
    display: grid;
    grid-template-columns: 3.5rem minmax(0, 1fr);
    gap: var(--space-2);
    align-items: start;
  }

  .cell > :global(:nth-child(n + 3)) {
    grid-column: 2;
  }

  .cell__value {
    padding-top: var(--space-2);
    color: var(--color-foreground-muted);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
  }

  @media (min-width: 1024px) {
    .cell {
      grid-template-columns: 3.5rem minmax(0, 3fr) minmax(0, 2fr) 11rem;
    }

    .cell > :global(:nth-child(n + 3)) {
      grid-column: auto;
    }
  }
</style>
