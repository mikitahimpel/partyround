<script lang="ts">
  import { Input } from "@partyround/ui/input";
  import { Button } from "@partyround/ui/button";
  import { Label } from "@partyround/ui/label";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    value: string;
    onSubmit: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    /** The field's own send button; off where the step bar below sends the answer. */
    withButton?: boolean;
  };
  let {
    value = $bindable(""),
    onSubmit,
    placeholder = m.game_quiz_text_input_placeholder(),
    disabled = false,
    withButton = true,
  }: Props = $props();
</script>

<form
  onsubmit={(event) => {
    event.preventDefault();
    onSubmit(value);
  }}
  class="quiz-text-answer"
>
  <Label for="quiz-text-answer" class="quiz-text-answer__label">
    {m.game_quiz_text_input_label()}
  </Label>
  <Input
    id="quiz-text-answer"
    bind:value
    {placeholder}
    {disabled}
    autocomplete="off"
    class="quiz-text-answer__input"
  />
  {#if withButton}
    <Button
      type="submit"
      size="lg"
      disabled={disabled || !value.trim()}
      class="quiz-text-answer__submit"
    >
      {m.game_quiz_text_input_submit()}
    </Button>
  {/if}
</form>

<style>
  .quiz-text-answer {
    display: grid;
    gap: var(--space-2);
  }

  .quiz-text-answer :global(.quiz-text-answer__label) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .quiz-text-answer :global(.quiz-text-answer__input) {
    --input-height: var(--space-11);
    font-size: var(--text-body-lg);
    border-radius: var(--card-nested-radius);
  }

  .quiz-text-answer :global(.quiz-text-answer__submit) {
    width: 100%;
  }

  @media (min-width: 1024px) {
    .quiz-text-answer {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: var(--space-3);
    }

    .quiz-text-answer :global(.quiz-text-answer__submit) {
      width: auto;
      padding-inline: var(--space-6);
    }
  }
</style>
