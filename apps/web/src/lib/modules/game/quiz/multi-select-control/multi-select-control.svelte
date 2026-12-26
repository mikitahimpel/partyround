<script lang="ts">
  import AnswerOptionButton from "../answer-option-button/answer-option-button.svelte";
  import * as m from "$lib/paraglide/messages";

  interface Option {
    id: string;
    label: string;
  }

  type Props = {
    options: ReadonlyArray<Option>;
    selected: ReadonlyArray<string>;
    onToggle: (optionId: string) => void;
    disabled?: boolean;
    /**
     * Optional set of option ids that are the correct answers — when provided,
     * each option renders in a reveal state instead of an interactive state.
     */
    correctIds?: ReadonlyArray<string> | null;
  };
  let {
    options,
    selected,
    onToggle,
    disabled = false,
    correctIds = null,
  }: Props = $props();

  const correctSet = $derived(correctIds ? new Set(correctIds) : null);

  function revealFor(optionId: string) {
    if (!correctSet) return null;
    if (correctSet.has(optionId)) return "correct" as const;
    return "incorrect" as const;
  }
</script>

<div
  class="quiz-options"
  role="group"
  aria-label={m.game_quiz_multi_select_aria()}
>
  {#each options as option, index (option.id)}
    <AnswerOptionButton
      selected={selected.includes(option.id)}
      onclick={() => onToggle(option.id)}
      {disabled}
      role="checkbox"
      ariaChecked={selected.includes(option.id)}
      keyLabel={String.fromCharCode(65 + index)}
      label={option.label}
      reveal={revealFor(option.id)}
    />
  {/each}
</div>

<style>
  .quiz-options {
    display: grid;
    gap: var(--space-2);
  }

  @media (min-width: 1024px) {
    .quiz-options {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-3);
    }
  }
</style>
