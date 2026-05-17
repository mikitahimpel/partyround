<script lang="ts">
  import AnswerOptionButton from "../answer-option-button/answer-option-button.svelte";
  import * as m from "$lib/paraglide/messages";

  interface Option {
    id: string;
    label: string;
  }

  type Props = {
    options: ReadonlyArray<Option>;
    selected: string | null;
    onSelect: (optionId: string) => void;
    disabled?: boolean;
  };
  let { options, selected, onSelect, disabled = false }: Props = $props();
</script>

<div class="answer-options" role="radiogroup" aria-label={m.game_quiz_single_select_aria()}>
  {#each options as option, index}
    <AnswerOptionButton
      selected={selected === option.id}
      onclick={() => onSelect(option.id)}
      {disabled}
      role="radio"
      ariaChecked={selected === option.id}
      keyLabel={String.fromCharCode(65 + index)}
      label={option.label}
    />
  {/each}
</div>

<style>
  .answer-options {
    display: grid;
    gap: 0.72rem;
  }
</style>
