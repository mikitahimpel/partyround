<script lang="ts">
  import { Input } from "$lib/ui/components/input";
  import { Button } from "$lib/ui/components/button";
  import { Label } from "$lib/ui/components/label";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    value: string;
    onSubmit: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
  };
  let {
    value = $bindable(""),
    onSubmit,
    placeholder = m.game_quiz_text_input_placeholder(),
    disabled = false,
  }: Props = $props();
</script>

<form onsubmit={(e) => { e.preventDefault(); onSubmit(value); }} class="quiz-text-answer">
  <div class="grid min-w-0 flex-1 gap-2">
    <Label for="quiz-text-answer" class="sr-only">{m.game_quiz_text_input_label()}</Label>
    <Input
      id="quiz-text-answer"
      bind:value
      {placeholder}
      {disabled}
      class="game-input flex-1"
    />
  </div>
  <Button type="submit" disabled={disabled || !value.trim()} class="game-submit-button">
    {m.game_quiz_text_input_submit()}
  </Button>
</form>
