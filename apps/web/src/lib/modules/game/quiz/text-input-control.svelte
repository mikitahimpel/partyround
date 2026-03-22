<script lang="ts">
  import { Input } from "$lib/ui/components/input";
  import { Button } from "$lib/ui/components/button";

  interface Props {
    value: string;
    onSubmit: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
  }

  let { value = $bindable(""), onSubmit, placeholder = "Type your answer...", disabled = false }: Props = $props();
</script>

<form onsubmit={(e) => { e.preventDefault(); onSubmit(value); }} class="flex gap-2">
  <Input bind:value {placeholder} {disabled} class="flex-1" />
  <Button type="submit" disabled={disabled || !value.trim()}>Submit</Button>
</form>
