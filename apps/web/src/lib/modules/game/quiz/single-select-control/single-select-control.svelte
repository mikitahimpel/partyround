<script lang="ts">
  import { Button } from "$lib/ui/components/button";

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

<div class="grid gap-2" role="radiogroup" aria-label="Select an answer">
  {#each options as option}
    <Button
      variant={selected === option.id ? "default" : "outline"}
      class="w-full justify-start text-left"
      onclick={() => onSelect(option.id)}
      {disabled}
      role="radio"
      aria-checked={selected === option.id}
    >
      {option.label}
    </Button>
  {/each}
</div>
