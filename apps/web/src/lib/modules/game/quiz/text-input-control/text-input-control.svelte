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

<form
  onsubmit={(e) => {
    e.preventDefault();
    onSubmit(value);
  }}
  class="quiz-text-answer"
>
  <div class="quiz-text-answer__field">
    <Label for="quiz-text-answer" class="quiz-text-answer__label">
      {m.game_quiz_text_input_label()}
    </Label>
    <Input
      id="quiz-text-answer"
      bind:value
      {placeholder}
      {disabled}
      class="quiz-text-answer__input"
    />
  </div>
  <div class="quiz-text-answer__submit-action">
    <Button
      type="submit"
      disabled={disabled || !value.trim()}
      class="quiz-text-answer__submit"
    >
      {m.game_quiz_text_input_submit()}
    </Button>
  </div>
</form>

<style>
  .quiz-text-answer {
    display: grid;
    gap: 0.75rem;
  }

  @media (min-width: 1024px) {
    .quiz-text-answer {
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: end;
      gap: 0.85rem;
    }
  }

  .quiz-text-answer__field {
    display: grid;
    min-width: 0;
    gap: 0.45rem;
  }

  .quiz-text-answer__submit-action {
    display: grid;
    min-width: 0;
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
    min-height: 3.25rem;
    padding-inline: 1rem;
    font-size: 1.02rem;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.94), rgba(255, 255, 255, 0.78)),
      rgba(255, 255, 255, 0.84);
    border: 1px solid rgba(16, 16, 20, 0.12);
    border-radius: 0.78rem;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.86),
      0 12px 28px rgba(16, 16, 20, 0.055);
  }

  :global(.quiz-text-answer__input:focus-visible) {
    border-color: rgba(84, 224, 212, 0.55);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.86),
      0 0 0 4px rgba(84, 224, 212, 0.18),
      0 12px 28px rgba(16, 16, 20, 0.07);
  }

  @media (min-width: 1024px) {
    :global(.quiz-text-answer__input) {
      min-height: 4rem;
      padding-inline: 1.3rem;
      font-size: 1.18rem;
      border-radius: 0.9rem;
    }
  }

  /* Mobile-first: light cream Submit, matching single/multi-select pattern.
     Inverts visual weight against the dark question hero above. */
  .quiz-text-answer__submit-action :global(.quiz-text-answer__submit) {
    width: 100%;
    min-height: 3.5rem;
    padding-inline: 1.5rem;
    background: #f5f4ef;
    color: #101014;
    border-radius: 0.85rem;
    box-shadow:
      0 16px 32px rgba(16, 16, 20, 0.1),
      inset 0 1px 0 rgba(255, 255, 255, 0.9),
      inset 0 0 0 1px rgba(16, 16, 20, 0.08);
  }

  .quiz-text-answer__submit-action :global(.quiz-text-answer__submit:hover:not([disabled])) {
    background: #fff;
  }

  @media (min-width: 1024px) {
    .quiz-text-answer__submit-action :global(.quiz-text-answer__submit) {
      min-height: 4rem;
      min-width: 11rem;
      padding-inline: 1.8rem;
      font-size: 1.05rem;
      background: #0a0a0a;
      color: #fff;
      border-radius: 0.9rem;
      box-shadow:
        0 18px 38px rgba(16, 16, 20, 0.2),
        inset 0 1px 0 rgba(255, 255, 255, 0.14);
    }

    .quiz-text-answer__submit-action :global(.quiz-text-answer__submit:hover:not([disabled])) {
      background: #262626;
    }
  }
</style>
