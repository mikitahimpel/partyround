<script lang="ts">
  import { BID_NAME, GIFT_NAME } from "@partyround/game-board";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Section } from "@partyround/ui/section";
  import { Select } from "@partyround/ui/select";
  import { Textarea } from "@partyround/ui/textarea";
  import { getLocale } from "$lib/paraglide/runtime";
  import * as m from "$lib/paraglide/messages";
  import { setSpecial, valueAt, valueRange, type EditableBoardSet } from "./board-set";

  // The set's title, id and language follow the pack's; `checkDraft` fills them in.
  type Props = { content: { set: EditableBoardSet } };

  let { content = $bindable() }: Props = $props();

  const specials = $derived([
    { value: "", label: m.library_board_special_none() },
    { value: "gift", label: GIFT_NAME[getLocale()] },
    { value: "bid", label: BID_NAME[getLocale()] },
  ]);
</script>

<div class="board-fields">
  <p class="board-fields__hint">{m.library_board_hint()}</p>

  {#each content.set.rounds as round, roundIndex (roundIndex)}
    <Section
      level={3}
      title={m.library_board_round_title({ number: roundIndex + 1, values: valueRange(roundIndex) })}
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

  <Section level={3} title={m.library_board_final_title()}>
    <Field id="board-final-theme" label={m.library_board_final_theme_label()}>
      {#snippet children(attributes)}
        <Input {...attributes} bind:value={content.set.final.theme} />
      {/snippet}
    </Field>
    <Field id="board-final-question" label={m.library_board_final_question_label()}>
      {#snippet children(attributes)}
        <Textarea {...attributes} rows={2} bind:value={content.set.final.question} />
      {/snippet}
    </Field>
    <Field id="board-final-answer" label={m.library_board_final_answer_label()}>
      {#snippet children(attributes)}
        <Input {...attributes} bind:value={content.set.final.answer} />
      {/snippet}
    </Field>
  </Section>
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
