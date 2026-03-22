<script lang="ts">
  import { Button } from "$lib/ui/components/button";

  interface Option {
    id: string;
    label: string;
  }

  interface Props {
    options: ReadonlyArray<Option>;
    selected: ReadonlyArray<string>;
    onToggle: (optionId: string) => void;
    disabled?: boolean;
  }

  let { options, selected, onToggle, disabled = false }: Props = $props();
</script>

<div class="grid gap-2">
  {#each options as option}
    <Button
      variant={selected.includes(option.id) ? "default" : "outline"}
      class="w-full justify-start text-left"
      onclick={() => onToggle(option.id)}
      {disabled}
    >
      {option.label}
    </Button>
  {/each}
</div>
