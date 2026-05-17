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
  };
  let { options, selected, onToggle, disabled = false }: Props = $props();
</script>

<div class="answer-options" role="group" aria-label={m.game_quiz_multi_select_aria()}>
  {#each options as option, index}
    <AnswerOptionButton
      selected={selected.includes(option.id)}
      onclick={() => onToggle(option.id)}
      {disabled}
      ariaPressed={selected.includes(option.id)}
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
