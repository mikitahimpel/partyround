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
  <div class="quiz-text-answer__field">
    <Label for="quiz-text-answer" class="quiz-text-answer__label">{m.game_quiz_text_input_label()}</Label>
    <Input
      id="quiz-text-answer"
      bind:value
      {placeholder}
      {disabled}
      class="game-input quiz-text-answer__input"
    />
  </div>
  <Button type="submit" disabled={disabled || !value.trim()} class="game-submit-button">
    {m.game_quiz_text_input_submit()}
  </Button>
</form>

<style>
  .quiz-text-answer {
    display: grid;
    gap: 0.75rem;
  }

  @media (max-width: 1023px) {
    .quiz-text-answer {
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: start;
    }
  }

  @media (max-width: 640px) {
    .quiz-text-answer {
      grid-template-columns: 1fr;
    }
  }

  .quiz-text-answer__field {
    display: grid;
    min-width: 0;
    flex: 1 1 0%;
    gap: var(--space-2);
  }
  :global(.quiz-text-answer__label) {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }
  :global(.quiz-text-answer__input) {
    flex: 1 1 0%;
  }

  :global(.game-input) {
    min-height: 3rem;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(255, 255, 255, 0.72)),
      rgba(255, 255, 255, 0.8);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.82),
      0 10px 24px rgba(16, 16, 20, 0.045);
  }

  :global(.game-submit-button) {
    min-height: 3rem;
    box-shadow:
      0 18px 38px rgba(16, 16, 20, 0.18),
      inset 0 1px 0 rgba(255, 255, 255, 0.13);
  }
</style>
