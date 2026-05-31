<script lang="ts">
  type Reveal = "correct" | "incorrect" | null;

  type Props = {
    selected: boolean;
    onclick: () => void;
    disabled?: boolean;
    keyLabel: string;
    label: string;
    role?: "radio";
    ariaChecked?: boolean | "true" | "false";
    ariaPressed?: boolean | "true" | "false";
    /** When set, locks the button into a reveal state (post-submit / round-ended). */
    reveal?: Reveal;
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
    reveal = null,
  }: Props = $props();
</script>

<button
  type="button"
  class="answer-option"
  class:is-selected={selected}
  class:is-reveal-correct={reveal === "correct"}
  class:is-reveal-incorrect={reveal === "incorrect"}
  {onclick}
  {disabled}
  {role}
  aria-checked={ariaChecked}
  aria-pressed={ariaPressed}
>
  <span class="answer-option__key" aria-hidden="true">{keyLabel}</span>
  <span class="answer-option__label">{label}</span>
  <span class="answer-option__mark" aria-hidden="true"></span>
</button>

<style>
  .answer-option {
    --opt-bg: rgba(255, 255, 255, 0.88);
    --opt-bg-hover: #fff;
    --opt-border: rgba(16, 16, 20, 0.12);
    --opt-border-width: 1px;
    --opt-text: #101014;
    --opt-key-bg: #f5d75c;
    --opt-key-fg: #1b1a16;
    --opt-mark: transparent;
    --opt-shadow: 0 8px 22px rgba(16, 16, 20, 0.05);
    position: relative;
    display: grid;
    grid-template-columns: 2.4rem minmax(0, 1fr) 1.1rem;
    align-items: center;
    gap: 0.85rem;
    width: 100%;
    min-height: 3.25rem;
    padding: 0.7rem 0.9rem;
    color: var(--opt-text);
    font: inherit;
    text-align: left;
    white-space: normal;
    background: var(--opt-bg);
    border: var(--opt-border-width) solid var(--opt-border);
    border-radius: 0.78rem;
    box-shadow: var(--opt-shadow);
    cursor: pointer;
    /* Decisive press feedback: interactive game element during live play. */
    transition: all 200ms var(--ease-out);
  }

  .answer-option:hover:not(:disabled):not(.is-selected) {
    background:
      linear-gradient(0deg, rgba(12, 10, 12, 0.04), rgba(12, 10, 12, 0.04)),
      var(--opt-bg-hover);
    border-color: rgba(16, 16, 20, 0.22);
    box-shadow: 0 22px 50px rgba(16, 16, 20, 0.09);
    transform: translateY(-1px);
  }

  .answer-option:active:not(:disabled):not(.is-selected) {
    transform: translateY(0);
    box-shadow: 0 8px 22px rgba(16, 16, 20, 0.05);
  }

  .answer-option:focus-visible {
    outline: 2px solid color-mix(in oklch, var(--ring) 60%, transparent);
    outline-offset: 2px;
  }

  .answer-option:disabled {
    cursor: not-allowed;
  }

  .answer-option:disabled:not(.is-selected):not(.is-reveal-correct):not(.is-reveal-incorrect) {
    opacity: 0.55;
  }

  /* Selected — armed state. The signature interaction. */
  .answer-option.is-selected {
    --opt-bg: linear-gradient(150deg, #18181c 0%, #0c0a0c 100%);
    --opt-border: rgba(84, 224, 212, 0.6);
    --opt-border-width: 2px;
    --opt-text: #fff;
    --opt-key-bg: #54e0d4;
    --opt-key-fg: #0c1b1a;
    --opt-mark: #54e0d4;
    --opt-shadow:
      0 26px 56px rgba(16, 16, 20, 0.28),
      0 0 0 1px rgba(84, 224, 212, 0.22),
      inset 0 0 0 1px rgba(84, 224, 212, 0.32),
      inset 0 1px 0 rgba(255, 255, 255, 0.07);
    transform: translateY(-2px) scale(1.01);
    background: var(--opt-bg);
  }

  /* Reveal — correct */
  .answer-option.is-reveal-correct {
    --opt-bg: linear-gradient(180deg, rgba(212, 245, 232, 0.92), rgba(255, 255, 255, 0.96));
    --opt-border: rgba(16, 185, 129, 0.42);
    --opt-text: #064e3b;
    --opt-key-bg: #16a34a;
    --opt-key-fg: #fff;
    --opt-mark: #16a34a;
    --opt-shadow:
      0 24px 46px rgba(16, 185, 129, 0.14),
      inset 2px 0 0 #16a34a;
    transform: translateY(-2px) scale(1.012);
    animation: answer-reveal-pop 420ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* Reveal — incorrect (when this was the user's selection) */
  .answer-option.is-reveal-incorrect.is-selected {
    --opt-bg: linear-gradient(150deg, #1a1416 0%, #0c0a0c 100%);
    --opt-border: rgba(255, 154, 75, 0.32);
    --opt-text: rgba(255, 255, 255, 0.82);
    --opt-key-bg: rgba(255, 154, 75, 0.92);
    --opt-key-fg: #1a0f06;
    --opt-mark: rgba(255, 154, 75, 0.92);
    --opt-shadow:
      0 18px 40px rgba(16, 16, 20, 0.22),
      inset 2px 0 0 #ff9a4b;
    transform: translateY(0);
  }

  /* Reveal — incorrect (and not selected by user) — dim out */
  .answer-option.is-reveal-incorrect:not(.is-selected) {
    --opt-bg: rgba(255, 255, 255, 0.6);
    --opt-border: rgba(16, 16, 20, 0.06);
    --opt-text: rgba(16, 16, 20, 0.42);
    --opt-key-bg: rgba(16, 16, 20, 0.06);
    --opt-key-fg: rgba(16, 16, 20, 0.42);
    --opt-shadow: none;
    opacity: 0.62;
  }

  .answer-option__key {
    display: grid;
    place-items: center;
    width: 2.4rem;
    height: 2.4rem;
    color: var(--opt-key-fg);
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1.05rem;
    font-weight: 680;
    line-height: 1;
    background: var(--opt-key-bg);
    border-radius: 0.6rem;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.32);
    transition:
      background-color 200ms ease-out,
      color 200ms ease-out;
  }

  .answer-option__label {
    min-width: 0;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.32;
    letter-spacing: 0;
  }

  /* Submitted-state dot — visible only when armed or revealed */
  .answer-option__mark {
    width: 0.62rem;
    height: 0.62rem;
    border-radius: 999px;
    background: var(--opt-mark);
    transition: background-color 200ms ease-out;
  }

  @media (min-width: 1024px) {
    .answer-option {
      --opt-border-width: 1.5px;
      grid-template-columns: 3.4rem minmax(0, 1fr) 1.2rem;
      gap: 1.2rem;
      min-height: 6rem;
      padding: 1.15rem 1.4rem;
      border-radius: 0.95rem;
    }

    .answer-option__key {
      width: 3.4rem;
      height: 3.4rem;
      font-size: 1.5rem;
      border-radius: 0.7rem;
    }

    .answer-option__label {
      font-size: 1.15rem;
      font-weight: 600;
      line-height: 1.3;
    }
  }

  @media (max-width: 640px) {
    .answer-option {
      min-height: 3.4rem;
      padding: 0.65rem 0.8rem;
    }
  }

  @keyframes answer-reveal-pop {
    0% {
      transform: translateY(-2px) scale(0.985);
    }
    55% {
      transform: translateY(-2px) scale(1.028);
    }
    100% {
      transform: translateY(-2px) scale(1.012);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .answer-option,
    .answer-option__key {
      transition: none;
    }

    .answer-option.is-selected,
    .answer-option.is-reveal-correct {
      transform: none;
      animation: none;
    }
  }
</style>
