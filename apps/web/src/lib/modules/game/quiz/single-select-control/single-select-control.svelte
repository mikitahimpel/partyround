<script lang="ts">
  import { Button } from "$lib/ui/components/button";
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
    <Button
      variant={selected === option.id ? "default" : "outline"}
      class="answer-option {selected === option.id ? 'answer-option--selected' : ''}"
      onclick={() => onSelect(option.id)}
      {disabled}
      role="radio"
      aria-checked={selected === option.id}
    >
      <span class="answer-option__key">{String.fromCharCode(65 + index)}</span>
      <span class="answer-option__label">{option.label}</span>
    </Button>
  {/each}
</div>
