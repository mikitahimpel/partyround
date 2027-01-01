<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import type { ImageRef } from "@partyround/schema";
  import PackImage from "../../core/pack-image/pack-image.svelte";

  type Reveal = "correct" | "incorrect" | null;

  type Props = {
    selected: boolean;
    onclick: () => void;
    disabled?: boolean;
    keyLabel: string;
    label: string;
    /** "radio" for one answer out of many, "checkbox" when several answers can be picked. */
    role?: "radio" | "checkbox";
    ariaChecked?: boolean | "true" | "false";
    ariaPressed?: boolean | "true" | "false";
    /** When set, locks the tile into a reveal state (post-submit / round-ended). */
    reveal?: Reveal;
    /** A picture answer: shown above the label, which still names the option. */
    image?: ImageRef;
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
    image,
  }: Props = $props();
</script>

<button
  type="button"
  class={[
    "answer-option",
    {
      "is-selected": selected,
      "is-checkbox": role === "checkbox",
      "is-reveal-correct": reveal === "correct",
      "is-reveal-incorrect": reveal === "incorrect",
      "has-picture": image !== undefined,
    },
  ]}
  {onclick}
  {disabled}
  {role}
  aria-checked={ariaChecked}
  aria-pressed={ariaPressed}
>
  {#if image}
    <span class="answer-option__picture">
      <PackImage {image} fallbackAlt={label} />
    </span>
  {/if}
  <span class="answer-option__key" aria-hidden="true">{keyLabel}</span>
  <span class="answer-option__label">{label}</span>
  <span class="answer-option__mark" aria-hidden="true">
    <Check strokeWidth={3} />
  </span>
</button>

<style>
  .answer-option__picture {
    grid-column: 1 / -1;
    overflow: hidden;
    border-radius: var(--control-radius);
    aspect-ratio: 4 / 3;
  }

  .answer-option__picture:empty {
    display: none;
  }

  .answer-option {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: var(--space-14);
    padding: var(--space-3) var(--space-3_5);
    color: var(--color-foreground);
    font: inherit;
    text-align: left;
    /* A choice is a fill, never an outline: chosen, right and wrong each change the fill. */
    background: var(--color-fill);
    border-radius: var(--card-nested-radius);
    cursor: pointer;
    transition:
      background-color var(--duration-fast) ease,
      transform var(--duration-fast) var(--ease-out);
  }

  @media (hover: hover) and (pointer: fine) {
    .answer-option:hover:not(:disabled) {
      background: var(--color-fill-hover);
    }

    .answer-option.is-selected:hover:not(:disabled) {
      background: var(--color-accent-soft);
    }
  }

  .answer-option:active:not(:disabled) {
    transform: scale(0.97);
  }


  .answer-option:disabled {
    cursor: default;
  }

  .answer-option:disabled:not(.is-selected):not(.is-reveal-correct) {
    color: var(--color-foreground-muted);
    background: transparent;
  }

  .answer-option.is-selected {
    background: var(--color-accent-soft);
  }

  .answer-option.is-reveal-correct {
    background: var(--color-success-soft);
  }

  .answer-option.is-reveal-incorrect.is-selected {
    background: var(--color-danger-soft);
  }

  .answer-option__key {
    display: grid;
    place-items: center;
    width: var(--space-7);
    height: var(--space-7);
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-semibold);
    line-height: 1;
    background: var(--color-surface);
    border-radius: var(--badge-radius);
    transition:
      background-color var(--duration-fast) ease,
      color var(--duration-fast) ease;
  }

  .is-selected .answer-option__key {
    color: var(--color-accent-foreground);
    background: var(--color-accent);
  }

  .answer-option__label {
    min-width: 0;
    font-size: var(--text-body-lg);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-body-lg--line-height);
    letter-spacing: var(--text-body-lg--letter-spacing);
    overflow-wrap: anywhere;
  }

  /* A picture card is half a phone wide: a smaller label that wraps between words only. */
  .has-picture {
    gap: var(--space-2);
    padding: var(--space-2_5, var(--space-2));
  }

  .has-picture .answer-option__label {
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
    overflow-wrap: break-word;
    hyphens: manual;
  }

  .answer-option__mark {
    display: grid;
    place-items: center;
    width: var(--space-5);
    height: var(--space-5);
    /* Empty, it is a ring (an inset shadow, not a border); chosen, a filled dot. */
    --mark-ring-width: 1.5px;
    color: transparent;
    background: transparent;
    border-radius: var(--pill-radius);
    box-shadow: inset 0 0 0 var(--mark-ring-width) var(--color-border-strong);
    transition:
      background-color var(--duration-fast) ease,
      box-shadow var(--duration-fast) ease,
      color var(--duration-fast) ease;
  }

  .is-checkbox .answer-option__mark {
    border-radius: var(--badge-radius);
  }

  .answer-option__mark :global(svg) {
    width: var(--space-3);
    height: var(--space-3);
  }

  .is-selected .answer-option__mark {
    color: var(--color-accent-foreground);
    background: var(--color-accent);
    box-shadow: none;
  }

  .is-reveal-correct .answer-option__mark {
    color: var(--color-surface);
    background: var(--color-success);
    box-shadow: none;
  }

  @media (min-width: 1024px) {
    .answer-option {
      min-height: var(--space-16);
      padding: var(--space-4);
    }
  }

  @media (pointer: coarse) {
    .answer-option {
      min-height: var(--space-14);
    }
  }
</style>
