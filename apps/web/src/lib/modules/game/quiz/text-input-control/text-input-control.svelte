<script lang="ts">
  import { Input } from "$lib/ui/components/input";
  import { Button } from "$lib/ui/components/button";
  import { Label } from "$lib/ui/components/label";

  type Props = {
    value: string;
    onSubmit: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
  };
  let { value = $bindable(""), onSubmit, placeholder = "Type your answer...", disabled = false }: Props = $props();
</script>

<form onsubmit={(e) => { e.preventDefault(); onSubmit(value); }} class="grid gap-2 sm:flex sm:items-start">
  <div class="grid min-w-0 flex-1 gap-2">
    <Label for="quiz-text-answer" class="sr-only">Answer</Label>
    <Input
      id="quiz-text-answer"
      bind:value
      {placeholder}
      {disabled}
      class="flex-1"
    />
  </div>
  <Button type="submit" disabled={disabled || !value.trim()}>Submit answer</Button>
</form>
