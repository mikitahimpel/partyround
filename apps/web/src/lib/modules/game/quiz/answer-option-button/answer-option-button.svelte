<script lang="ts">
  type Props = {
    selected: boolean;
    onclick: () => void;
    disabled?: boolean;
    keyLabel: string;
    label: string;
    role?: "radio";
    ariaChecked?: boolean | "true" | "false";
    ariaPressed?: boolean | "true" | "false";
  };
  let {
    selected,
    onclick,
    disabled = false,
    keyLabel,
    label,
    role,
    ariaChecked,
    ariaPressed,
  }: Props = $props();
</script>

<button
  type="button"
  class="answer-option"
  class:answer-option--selected={selected}
  {onclick}
  {disabled}
  {role}
  aria-checked={ariaChecked}
  aria-pressed={ariaPressed}
>
  <span class="answer-option__key">{keyLabel}</span>
  <span class="answer-option__label">{label}</span>
</button>

<style>
  .answer-option {
    display: inline-flex;
    align-items: center;
    justify-content: flex-start;
    gap: 0.5rem;
    width: 100%;
    min-height: 3.25rem;
    padding: 0.58rem 0.7rem;
    color: #101014;
    font: inherit;
    text-align: left;
    white-space: normal;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.86), rgba(255, 255, 255, 0.62)),
      rgba(255, 255, 255, 0.74);
    border: 1px solid rgba(16, 16, 20, 0.11);
    border-radius: 0.58rem;
    box-shadow:
      0 12px 26px rgba(16, 16, 20, 0.055),
      inset 0 1px 0 rgba(255, 255, 255, 0.75);
    cursor: pointer;
    transition:
      border-color 150ms,
      background 150ms,
      transform 150ms;
  }

  .answer-option:hover:not(:disabled) {
    border-color: rgba(16, 16, 20, 0.18);
    background: rgba(255, 255, 255, 0.88);
    transform: translateY(-1px);
  }

  .answer-option:focus-visible {
    outline: 2px solid color-mix(in oklch, var(--ring) 60%, transparent);
    outline-offset: 2px;
  }

  .answer-option:disabled {
    cursor: not-allowed;
    opacity: 0.65;
  }

  .answer-option--selected {
    color: #fff;
    background:
      radial-gradient(circle at 100% 0%, rgba(35, 183, 210, 0.22), transparent 8rem),
      linear-gradient(145deg, #18181c 0%, #101014 100%);
    border-color: rgba(16, 16, 20, 0.42);
    box-shadow:
      0 18px 36px rgba(16, 16, 20, 0.16),
      inset 0 1px 0 rgba(255, 255, 255, 0.13);
  }

  .answer-option__key {
    display: grid;
    width: 2rem;
    height: 2rem;
    flex: 0 0 auto;
    color: #101014;
    font-size: 0.78rem;
    font-weight: 800;
    place-items: center;
    background: #f5d75c;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: 999px;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.54);
  }

  .answer-option--selected .answer-option__key {
    background: #23b7d2;
    border-color: rgba(255, 255, 255, 0.16);
  }

  .answer-option__label {
    min-width: 0;
    font-weight: 720;
    line-height: 1.3;
  }

  @media (max-width: 640px) {
    .answer-option {
      min-height: 3rem;
    }
  }
</style>
