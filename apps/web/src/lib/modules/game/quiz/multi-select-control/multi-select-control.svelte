<script lang="ts">
  import { Button } from "$lib/ui/components/button";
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
    <Button
      variant={selected.includes(option.id) ? "default" : "outline"}
      class="answer-option {selected.includes(option.id) ? 'answer-option--selected' : ''}"
      onclick={() => onToggle(option.id)}
      {disabled}
      aria-pressed={selected.includes(option.id)}
    >
      <span class="answer-option__key">{String.fromCharCode(65 + index)}</span>
      <span class="answer-option__label">{option.label}</span>
    </Button>
  {/each}
</div>
